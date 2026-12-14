<script setup>
import { computed, reactive, watchEffect } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useMaterielTypeStore } from "../../stores/materiel/Type";
import ArticleService from "../../services/materiel/ArticleService";
import SelectEmplacement from "../materiel/SelectEmplacement.vue";
import SelectCouleur from "../materiel/SelectCouleur.vue";
import { useNotification } from "../../composables/useNotification.js";
import { toDateInputValue } from "../../tools/index.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import permissions from "../../composables/permissions.js";

const { data, callback } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
  callback: {
    type: Function,
    default: () => {},
  },
});

const notify = useNotification();

// Options d'ouverture, hors champs de l'article :
// - enregistrer(article) : remplace la création (ex. traitement d'un écart d'inventaire) ;
// - quantiteFixe : la quantité ne se modifie pas ; sansVehicule : pas de type véhicule ;
// - typePropose / typeProposeNumerote : nom et numérotation proposés pour un type à créer.
const {
  vehiculeUniquement,
  sansVehicule,
  quantiteFixe,
  enregistrer,
  typePropose,
  typeProposeNumerote,
  ...articleData
} = data ?? {};

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  quantite: 1,
  disponible_intervention: true,
  ...articleData,
  // L'API sérialise la date en ISO complet, l'input attend "YYYY-MM-DD" :
  // sans cette normalisation la valeur repart telle quelle et l'API la rejette.
  date_peremption: toDateInputValue(articleData.date_peremption),
  emplacementRepresentee: { ...data?.emplacement_representee },
});

const typeStore = useMaterielTypeStore();
await typeStore.fetchMaterielTypes();

const type = computed(() => typeStore.liste.find((t) => t.id == form.materiel_type_id));

// Un article est_emplacement (ex: véhicule) déjà existant peut changer de type,
// mais uniquement vers un autre sous-type partageant le même discriminant. Ne
// s'applique pas à la création : un nouvel article doit pouvoir choisir
// n'importe quel type, y compris changer d'avis après un premier choix.
// Depuis le flux "Ajouter un emplacement > Véhicule", seuls les types véhicule
// (est_emplacement) sont pertinents à la création.
// Seuls les types actifs sont proposés, sauf le type déjà sélectionné.
const typeOptions = computed(() => {
  const actifs = typeStore.liste.filter((t) => t.statut || t.id == form.materiel_type_id);
  if (form.id && type.value?.est_emplacement) {
    return actifs.filter((t) => t.type === type.value.type);
  }
  if (!form.id && vehiculeUniquement) {
    return actifs.filter((t) => t.est_emplacement);
  }
  if (sansVehicule) {
    return actifs.filter((t) => !t.est_emplacement);
  }
  return actifs;
});

const { showModal, closeModal, resize } = useModalStore();
const peutCreerType = useHasPermission(permissions.MATERIEL.CONFIG);

// Le type créé revient dans cette fenêtre, déjà choisi, avec la saisie en cours
const creerType = () =>
  showModal({
    component: "ModalMaterielType",
    data: { designation: typePropose ?? "", est_numerote: typeProposeNumerote ?? false },
    callback: (nouveau) => {
      if (nouveau?.id) {
        showModal({
          component: "ModalArticle",
          data: { ...data, ...form, materiel_type_id: nouveau.id },
          callback,
        });
      }
    },
  });

watchEffect(() => resize(type.value?.est_emplacement ? 1 : 0));

const save = async () => {
  const isCreation = (form.id || 0) === 0;

  if (type.value?.est_emplacement) {
    if (!form.emplacementRepresentee.couleur_id) {
      notify.warning("Veuillez sélectionner une couleur");
      return;
    }
  } else if (!form.sapeur_id && !form.emplacement_id) {
    // Un article doit être rattaché soit à un sapeur, soit à un emplacement.
    // Ici seul l'emplacement est saisissable (les articles attribués à un sapeur
    // masquent ce champ), donc le seul cas invalide possible est « ni l'un ni
    // l'autre » : on l'empêche pour ne pas envoyer un payload rejeté par l'API.
    notify.warning("Veuillez sélectionner un emplacement");
    return;
  }

  const payload = type.value?.est_emplacement
    ? {
        ...form,
        emplacement_id: null,
        sapeur_id: null,
        emplacement: form.emplacementRepresentee,
      }
    : form;
  // Le statut (actif/inactif) n'existe plus sur l'article ni sur l'emplacement représenté.
  delete payload.statut;
  if (payload.emplacement) delete payload.emplacement.statut;

  const action = isCreation ? ArticleService.creerArticles : ArticleService.updateArticles;
  const { ok } = await submit(
    () => (enregistrer ? enregistrer(payload) : action([payload])),
    "Erreur lors de la sauvegarde de l'article",
  );
  if (ok) {
    closeModal();
    callback();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un article</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="modal-body">
      <base-select
        v-model="form.materiel_type_id"
        :required="true"
        placeholder="<Sélectionnez un type de matériel>"
        :disabled="form.id && !type?.est_emplacement"
        class="mb-3"
        :error="errors['materiel_type_id']"
        label="Matériel type"
        display-key="designation"
        :options="typeOptions"
      />
      <div
        v-if="!form.id && (typePropose || peutCreerType)"
        class="d-flex flex-wrap gap-2 align-items-center mb-3"
      >
        <span v-if="typePropose" class="small text-body-secondary flex-grow-1">
          Type proposé par le sapeur : « {{ typePropose }} »
        </span>
        <button
          v-if="peutCreerType"
          type="button"
          class="btn btn-outline-primary btn-sm"
          @click="creerType"
        >
          <font-awesome-icon :icon="['fas', 'plus']" class="me-1" />
          Créer un nouveau type
        </button>
      </div>
      <base-input
        v-if="!form.id && type && !type.est_numerote"
        v-model="form.quantite"
        label="Quantité"
        :readonly="quantiteFixe"
        required
        min="1"
        max="50"
        type="number"
        :error="errors['quantite']"
        class="mb-3"
      />
      <select-emplacement
        v-if="!type?.est_emplacement && (!form.id || form.emplacement_id)"
        v-model="form.emplacement_id"
        :required="!form.sapeur_id"
        label="Emplacement"
        class="mb-3"
      />

      <div v-if="type && type.est_emplacement" class="row">
        <div class="col-6">
          <legend class="w-auto px-2 fs-6 mb-2">Véhicule</legend>
          <fieldset class="border rounded p-3 h-100">
            <base-input
              v-model="form.designation"
              label="Désignation"
              required
              :error="errors['designation']"
              class="mb-3"
            />
            <base-checkbox
              v-model="form.disponible_intervention"
              class="mb-3"
              label="Disponible en intervention"
            />
            <base-input
              v-model="form.immatriculation"
              label="Immatriculation"
              :error="errors['immatriculation']"
              class="mb-3"
            />
            <base-input
              v-model="form.chassis"
              label="Chassis"
              :error="errors['chassis']"
              class="mb-3"
            />
            <base-checkbox
              v-model="form.est_etiquete"
              class="mb-3"
              label="Est étiquetté correctement"
            />
            <base-input
              v-if="type.est_numerote"
              v-model="form.numero"
              label="Numéro"
              required
              :error="errors['numero']"
              class="mb-3"
            />
            <base-input v-model="form.achat" label="Achat" :error="errors['achat']" class="mb-3" />
            <base-input
              v-model="form.remarque"
              label="Remarque"
              :error="errors['remarque']"
              class="mb-0"
            />
          </fieldset>
        </div>
        <div class="col-6">
          <legend class="w-auto px-2 fs-6 mb-2">Emplacement</legend>
          <fieldset class="border rounded p-3 h-100">
            <select-emplacement
              v-model="form.emplacementRepresentee.parent_id"
              :emplacement-id-to-ignore="form.emplacementRepresentee.id ?? -1"
              :emplacement-racine="true"
              :filtre="(e) => !!e.statut || e.id === form.emplacementRepresentee.parent_id"
              label="Où sera garé ce véhicule"
              class="mb-3"
            />
            <select-couleur
              v-model="form.emplacementRepresentee.couleur_id"
              label="Couleur de l'emplacement"
              class="mb-3"
            />
            <base-checkbox
              v-model="form.emplacementRepresentee.est_etiquete"
              class="mb-3"
              label="Emplacement étiqueté"
            />
            <base-checkbox
              v-model="form.emplacementRepresentee.est_compartimentable"
              class="mb-0"
              label="Emplacement compartimenté"
            />
          </fieldset>
        </div>
      </div>

      <template v-else>
        <base-input
          v-if="type && form.emplacement_id"
          v-model="form.compartiment"
          label="Compartiment"
          :error="errors['compartiment']"
          class="mb-3"
        />
        <base-checkbox
          v-model="form.est_etiquete"
          class="mb-3"
          label="Est étiquetté correctement"
        />
        <base-input
          v-if="type && type.est_numerote"
          v-model="form.numero"
          label="Numéro"
          required
          :error="errors['numero']"
          class="mb-3"
        />
        <base-input
          v-if="type && type.est_taillee"
          v-model="form.taille"
          label="Taille"
          :error="errors['taille']"
          class="mb-3"
        />
        <base-input
          v-if="type && type.est_perimable"
          v-model="form.date_peremption"
          label="Péremption"
          required
          type="date"
          :error="errors['date_peremption']"
          class="mb-3"
        />
        <base-input v-model="form.achat" label="Achat" :error="errors['achat']" class="mb-3" />
        <base-input
          v-model="form.remarque"
          label="Remarque"
          :error="errors['remarque']"
          class="mb-3"
        />
      </template>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
