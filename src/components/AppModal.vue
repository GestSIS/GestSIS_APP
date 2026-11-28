<script setup>
import {
  defineAsyncComponent,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  useTemplateRef,
  watch,
} from "vue";
import { useModalStore } from "../stores/common/Modal";

const components = Object.fromEntries(
  Object.entries(import.meta.glob("./modal/*.vue")).map(([key, value]) => {
    const name = key.split("/").pop().replace(".vue", "");
    return [name, defineAsyncComponent(value)];
  }),
);

const modal = useModalStore();

// Accessibilité : la modale ouverte reçoit le focus, le garde (Tab boucle à
// l'intérieur, le reste de la page est rendu `inert`) et le rend à l'élément qui
// l'a ouverte à la fermeture. Son nom accessible est le `.dialog-title` du contenu.
const racine = useTemplateRef("racine");
const dialogue = useTemplateRef("dialogue");
const confirmation = useTemplateRef("confirmation");
const titreId = ref(null);
const chargement = ref(false);
let declencheur = null;
let focusAvantConfirmation = null;

const FOCUSABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

const elementsFocusables = (conteneur) =>
  [...conteneur.querySelectorAll(FOCUSABLES)].filter((el) => el.getClientRects().length > 0);

const rendreFocus = (element) => {
  nextTick(() => {
    if (element?.isConnected) {
      element.focus();
    }
  });
};

// Les frères de l'AppModal dans le layout (sidebar, navbar, contenu de la page).
const setFondInerte = (inerte) => {
  const parent = racine.value?.parentElement;
  if (!parent) {
    return;
  }
  for (const enfant of parent.children) {
    if (enfant !== racine.value) {
      enfant.inert = inerte;
    }
  }
};

watch(
  () => modal.visible,
  (visible) => {
    if (visible) {
      // Flush "pre" : le DOM n'a pas encore changé, le focus est toujours sur le déclencheur.
      declencheur = document.activeElement;
      setFondInerte(true);
    } else {
      setFondInerte(false);
      rendreFocus(declencheur);
      declencheur = null;
    }
  },
);

// Appelé quand le contenu (composant asynchrone) de la modale est rendu, y compris
// lorsqu'une modale en remplace une autre sans fermeture.
const contenuPret = () => {
  chargement.value = false;
  const titre = dialogue.value?.querySelector(".dialog-title");
  if (titre && !titre.id) {
    titre.id = "app-modal-titre";
  }
  titreId.value = titre?.id ?? null;
  // Une modale qui place elle-même le focus (champ de recherche, autofocus…) garde la main.
  if (dialogue.value && !dialogue.value.contains(document.activeElement)) {
    dialogue.value.focus();
  }
};

const pieger = (e) => {
  const conteneur = confirmationVisible.value ? confirmation.value : dialogue.value;
  if (!conteneur) {
    return;
  }
  const focusables = elementsFocusables(conteneur);
  if (focusables.length === 0) {
    e.preventDefault();
    conteneur.focus();
    return;
  }
  const premier = focusables[0];
  const dernier = focusables[focusables.length - 1];
  const actif = document.activeElement;
  const horsModale = actif === conteneur || !conteneur.contains(actif);
  if (e.shiftKey && (horsModale || actif === premier)) {
    e.preventDefault();
    dernier.focus();
  } else if (!e.shiftKey && (horsModale || actif === dernier)) {
    e.preventDefault();
    premier.focus();
  }
};

// Une saisie a eu lieu dans la modale ouverte : la quitter avec Échap, la croix ou
// le bouton Fermer / Annuler demande confirmation. Détecté ici, sur les évènements
// natifs, pour couvrir toutes les modales sans que chacune ait à le gérer.
const modifiee = ref(false);
const confirmationVisible = ref(false);
const boutonRester = useTemplateRef("bouton-rester");
const BOUTONS_SORTIE =
  ".dialog-header .btn-close, .dialog-footer .theme-secondary:is(.btn-solid, .btn-outline)";
// Bouton de sortie cliqué, à relancer si l'utilisateur confirme : chaque modale
// garde ainsi sa propre façon de se fermer.
let boutonEnAttente = null;

watch(
  () => [modal.visible, modal.component, modal.data],
  () => {
    modifiee.value = false;
    confirmationVisible.value = false;
    boutonEnAttente = null;
  },
);

const demanderConfirmation = () => {
  focusAvantConfirmation = document.activeElement;
  confirmationVisible.value = true;
  nextTick(() => boutonRester.value?.focus());
};

const rester = () => {
  confirmationVisible.value = false;
  boutonEnAttente = null;
  rendreFocus(focusAvantConfirmation);
  focusAvantConfirmation = null;
};

const quitter = () => {
  confirmationVisible.value = false;
  if (boutonEnAttente) {
    const bouton = boutonEnAttente;
    boutonEnAttente = null;
    modifiee.value = false;
    bouton.click();
    return;
  }
  (modal.callback() ?? Promise.resolve()).then((close) => {
    if (close ?? true) {
      modal.closeModal();
    }
  });
};

const escapeHandler = (e) => {
  if (e.key === "Tab" && modal.visible) {
    pieger(e);
    return;
  }
  if (e.key !== "Escape" || e.repeat || !modal.visible) {
    return;
  }
  if (confirmationVisible.value) {
    rester();
  } else if (modifiee.value) {
    demanderConfirmation();
  } else {
    quitter();
  }
};
const interceptionSortie = (e) => {
  const bouton = modifiee.value ? e.target.closest(BOUTONS_SORTIE) : null;
  if (bouton) {
    e.stopPropagation();
    e.preventDefault();
    boutonEnAttente = bouton;
    demanderConfirmation();
  }
};
onMounted(() => document.addEventListener("keydown", escapeHandler));
onUnmounted(() => {
  document.removeEventListener("keydown", escapeHandler);
  setFondInerte(false);
});
</script>

<template>
  <div ref="racine">
    <!-- Modale : <dialog> ouvert en non modal (attribut open, pas showModal()) pour rester
         hors du top layer, sinon les popovers téléportés dans <body> (vue3-select-component,
         floating-vue) passeraient dessous. Focus, inert et fond restent gérés ici. -->
    <div v-if="modal.visible" class="app-modal-fond"></div>
    <dialog
      v-if="modal.visible"
      ref="dialogue"
      open
      class="dialog dialog-nonmodal dialog-scrollable"
      :class="
        {
          [-1]: 'dialog-sm',
          0: '', // Default
          1: 'dialog-lg',
          2: 'dialog-xl',
          3: 'dialog-pleine-largeur',
        }[modal.size]
      "
      tabindex="-1"
      aria-modal="true"
      :aria-labelledby="titreId"
      :aria-busy="chargement"
      :inert="confirmationVisible"
      @click.capture="interceptionSortie"
      @input.capture="modifiee = true"
      @change.capture="modifiee = true"
    >
      <suspense @pending="chargement = true" @resolve="contenuPret">
        <component
          :is="components[modal.component]"
          :callback="modal.callback"
          :data="modal.data"
          class="app-modal-contenu"
        ></component>
        <template #fallback>
          <div class="dialog-body d-flex justify-content-center" role="status">
            <div class="spinner-border" aria-hidden="true"></div>
            <span class="visually-hidden">Chargement…</span>
          </div>
        </template>
      </suspense>
    </dialog>
    <!-- Confirmation au-dessus de la modale, qui reste affichée pour ne pas perdre la saisie
         (le store n'affiche qu'une modale à la fois : modal.confirm() la remplacerait). -->
    <template v-if="confirmationVisible">
      <div class="app-modal-fond app-modal-fond-confirmation"></div>
      <dialog
        ref="confirmation"
        open
        class="dialog dialog-nonmodal dialog-sm app-modal-confirmation"
        tabindex="-1"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="app-modal-confirmation-titre"
        aria-describedby="app-modal-confirmation-texte"
      >
        <div class="dialog-header">
          <h5 id="app-modal-confirmation-titre" class="dialog-title">Quitter sans enregistrer ?</h5>
        </div>
        <div id="app-modal-confirmation-texte" class="dialog-body">
          Les informations saisies seront perdues.
        </div>
        <div class="dialog-footer">
          <button type="button" class="btn-outline theme-danger" @click="quitter">Quitter</button>
          <button ref="bouton-rester" type="button" class="btn-solid theme-primary" @click="rester">
            Continuer la saisie
          </button>
        </div>
      </dialog>
    </template>
  </div>
</template>

<style scoped>
/* Fond des modales : .modal-backdrop n'existe plus en Bootstrap 6 (::backdrop natif,
   réservé aux <dialog> ouverts avec showModal()). */
.app-modal-fond {
  position: fixed;
  inset: 0;
  z-index: calc(var(--z-dialog) - 1);
  background-color: var(--dialog-backdrop-bg, rgb(0 0 0 / 50%));
}

.app-modal-fond-confirmation {
  z-index: 1060;
}

.app-modal-confirmation {
  z-index: 1065;
}

/* Le composant de la modale s'intercale entre le <dialog> et ses dialog-header/body/footer :
   il reprend la colonne flex du dialog pour que seul dialog-body défile. */
.app-modal-contenu {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
</style>
