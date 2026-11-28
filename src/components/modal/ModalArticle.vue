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

const awn = useNotification();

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
      awn.warning("Veuillez sélectionner une couleur");
      return;
    }
  } else if (!form.sapeur_id && !form.emplacement_id) {
    // Un article doit être rattaché soit à un sapeur, soit à un emplacement.
    // Ici seul l'emplacement est saisissable (les articles attribués à un sapeur
    // masquent ce champ), donc le seul cas invalide possible est « ni l'un ni
    // l'autre » : on l'empêche pour ne pas envoyer un payload rejeté par l'API.
    awn.warning("Veuillez sélectionner un emplacement");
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
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} un article</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <base-select
        v-model="form.materiel_type_id"
        :required="true"
        placeholder="<Sélectionnez un type de matériel>"
        :disabled="form.id && !type?.est_emplacement"
        class="mb-5"
        :class="{ 'is-invalid': errors['materiel_type_id'] }"
        label="Matériel type"
        display-key="designation"
        :options="typeOptions"
      />
      <div
        v-if="!form.id && (typePropose || peutCreerType)"
        class="d-flex flex-wrap gap-3 align-items-center mb-5"
      >
        <span v-if="typePropose" class="small fg-secondary flex-grow-1">
          Type proposé par le sapeur : « {{ typePropose }} »
        </span>
        <button
          v-if="peutCreerType"
          type="button"
          class="btn-outline theme-primary btn-sm"
          @click="creerType"
        >
          <font-awesome-icon :icon="['fas', 'plus']" class="me-1" />
          Créer un nouveau type
        </button>
      </div>
      <div v-if="!form.id && type && !type.est_numerote" class="mb-5">
        <label for="quantite">Quantité</label>
        <input
          id="quantite"
          v-model="form.quantite"
          :readonly="quantiteFixe"
          required
          min="1"
          max="50"
          type="number"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['quantite'] }"
        />
      </div>
      <select-emplacement
        v-if="!type?.est_emplacement && (!form.id || form.emplacement_id)"
        v-model="form.emplacement_id"
        :required="!form.sapeur_id"
        label="Emplacement"
        class="mb-5"
      />

      <div v-if="type && type.est_emplacement" class="row">
        <div class="col-6">
          <legend class="w-auto px-3 fs-md mb-3">Véhicule</legend>
          <fieldset class="border rounded p-5 h-100">
            <div class="mb-5">
              <label for="designation">Désignation</label>
              <input
                id="designation"
                v-model="form.designation"
                required
                type="text"
                class="form-control form-control-sm"
                :class="{ 'is-invalid': errors['designation'] }"
              />
            </div>
            <base-checkbox
              v-model="form.disponible_intervention"
              class="mb-5"
              label="Disponible en intervention"
            />
            <div class="mb-5">
              <label for="immatriculation">Immatriculation</label>
              <input
                id="immatriculation"
                v-model="form.immatriculation"
                type="text"
                class="form-control form-control-sm"
                :class="{ 'is-invalid': errors['immatriculation'] }"
              />
            </div>
            <div class="mb-5">
              <label for="chassis">Chassis</label>
              <input
                id="chassis"
                v-model="form.chassis"
                type="text"
                class="form-control form-control-sm"
                :class="{ 'is-invalid': errors['chassis'] }"
              />
            </div>
            <base-checkbox
              v-model="form.est_etiquete"
              class="mb-5"
              label="Est étiquetté correctement"
            />
            <div v-if="type.est_numerote" class="mb-5">
              <label for="numero">Numéro</label>
              <input
                id="numero"
                v-model="form.numero"
                required
                type="text"
                class="form-control form-control-sm"
                :class="{ 'is-invalid': errors['numero'] }"
              />
            </div>
            <div class="mb-5">
              <label for="achat">Achat</label>
              <input
                id="achat"
                v-model="form.achat"
                type="text"
                class="form-control form-control-sm"
                :class="{ 'is-invalid': errors['achat'] }"
              />
            </div>
            <div class="mb-0">
              <label for="remarque">Remarque</label>
              <input
                id="remarque"
                v-model="form.remarque"
                type="text"
                class="form-control form-control-sm"
                :class="{ 'is-invalid': errors['remarque'] }"
              />
            </div>
          </fieldset>
        </div>
        <div class="col-6">
          <legend class="w-auto px-3 fs-md mb-3">Emplacement</legend>
          <fieldset class="border rounded p-5 h-100">
            <select-emplacement
              v-model="form.emplacementRepresentee.parent_id"
              :emplacement-id-to-ignore="form.emplacementRepresentee.id ?? -1"
              :emplacement-racine="true"
              label="Où sera garé ce véhicule"
              class="mb-5"
            />
            <select-couleur
              v-model="form.emplacementRepresentee.couleur_id"
              label="Couleur de l'emplacement"
              class="mb-5"
            />
            <base-checkbox
              v-model="form.emplacementRepresentee.est_etiquete"
              class="mb-5"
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
        <div v-if="type && form.emplacement_id" class="mb-5">
          <label for="compartiment">Compartiment</label>
          <input
            id="compartiment"
            v-model="form.compartiment"
            type="text"
            class="form-control form-control-sm"
            :class="{ 'is-invalid': errors['compartiment'] }"
          />
        </div>
        <base-checkbox
          v-model="form.est_etiquete"
          class="mb-5"
          label="Est étiquetté correctement"
        />
        <div v-if="type && type.est_numerote" class="mb-5">
          <label for="numero">Numéro</label>
          <input
            id="numero"
            v-model="form.numero"
            required
            type="text"
            class="form-control form-control-sm"
            :class="{ 'is-invalid': errors['numero'] }"
          />
        </div>
        <div v-if="type && type.est_taillee" class="mb-5">
          <label for="taille">Taille</label>
          <input
            id="taille"
            v-model="form.taille"
            type="text"
            class="form-control form-control-sm"
            :class="{ 'is-invalid': errors['taille'] }"
          />
        </div>
        <div v-if="type && type.est_perimable" class="mb-5">
          <label for="date_peremption" class="form-label">Péremption</label>
          <input
            id="date_peremption"
            v-model="form.date_peremption"
            required
            type="date"
            class="form-control form-control-sm"
            :class="{ 'is-invalid': errors['date_peremption'] }"
          />
        </div>
        <div class="mb-5">
          <label for="achat">Achat</label>
          <input
            id="achat"
            v-model="form.achat"
            type="text"
            class="form-control form-control-sm"
            :class="{ 'is-invalid': errors['achat'] }"
          />
        </div>
        <div class="mb-5">
          <label for="remarque">Remarque</label>
          <input
            id="remarque"
            v-model="form.remarque"
            type="text"
            class="form-control form-control-sm"
            :class="{ 'is-invalid': errors['remarque'] }"
          />
        </div>
      </template>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
