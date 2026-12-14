<script setup>
import { computed, ref } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useMaterielTypeStore } from "../../stores/materiel/Type.js";
import { useTuyauDiametreStore } from "../../stores/materiel/TuyauDiametre.js";
import { useBatterieTypeStore } from "../../stores/materiel/BatterieType.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import SelectCategorie from "../materiel/SelectCategorie.vue";
import { useSubmit } from "../../composables/useSubmit.js";

// callback(type) : appelé avec le type enregistré, une fois la fenêtre fermée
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

const { errors, isSubmitting, submit } = useSubmit();
const activeItem = ref({
  type: 0,
  est_attribuable: false,
  est_numerote: false,
  est_taillee: false,
  a_batterie: false,
  est_perimable: false,
  statut: true,
  disponible_intervention: false,
  type_unite_id: 1,
  ...data,
  tuyau: data?.tuyau ?? {
    separement: true,
  },
  batterie: data.batterie ?? {},
});

const typeStore = useMaterielTypeStore();
const diametreStore = useTuyauDiametreStore();
const batterieStore = useBatterieTypeStore();
const uniteStore = useUniteStore();

await Promise.all([
  diametreStore.fetchTuyauDiametres(),
  batterieStore.fetchBatterieTypes(),
  uniteStore.fetchUnites(),
]);

// Véhicules (3) et hangars (4) ne sont jamais du matériel d'intervention
const estMaterielIntervention = computed(() => ![3, 4].includes(activeItem.value.type));

const { closeModal, resize } = useModalStore();
resize(1);
const notify = useNotification();
const save = async () => {
  if (activeItem.value.materiel_categorie_id == null) {
    notify.alert("Veuillez sélectionnez une catégorie");
    return;
  }
  const action =
    (activeItem.value.id || 0) === 0 ? typeStore.addMaterielType : typeStore.updateMaterielType;
  const { ok, data: type } = await submit(
    () => action(activeItem.value),
    "Erreur lors de la sauvegarde du matériel type",
  );
  if (ok) {
    closeModal();
    callback(type);
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ activeItem.id ? "Modifier" : "Ajouter" }} un matériel type</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="modal-body">
      <div class="row">
        <div class="col-6">
          <base-input
            v-model="activeItem.designation"
            label="Désignation"
            required
            :error="errors['designation']"
            class="mb-3"
          />
          <base-select
            v-model="activeItem.type"
            :required="true"
            class="mb-3"
            label="Type"
            :options="[
              { id: 0, designation: 'Standard' },
              { id: 1, designation: 'Tuyau' },
              { id: 3, designation: 'Vehicule' },
            ]"
          />
          <select-categorie
            v-model="activeItem.materiel_categorie_id"
            :error="errors['materiel_categorie_id']"
            label="Catégorie"
            class="mb-3"
          />
          <base-select
            v-if="estMaterielIntervention"
            v-model="activeItem.type_unite_id"
            :error="errors['type_unite_id']"
            label="Unité"
            display-key="unite"
            :options="uniteStore.liste"
            required
            class="mb-3"
          />
          <base-input
            v-model="activeItem.fournisseur"
            label="Fournisseur"
            :error="errors['fournisseur']"
            class="mb-3"
          />
          <base-input
            v-model="activeItem.numero_fournisseur"
            label="Numéro d'article fournisseur"
            :error="errors['numero_fournisseur']"
            class="mb-3"
          />
          <base-input v-model="activeItem.prix" label="Prix" :error="errors['prix']" class="mb-3" />
          <base-input
            v-model="activeItem.reparateur"
            label="Réparateur"
            :error="errors['reparateur']"
            class="mb-3"
          />
          <base-input
            v-model="activeItem.remarque"
            label="Remarque"
            :error="errors['remarque']"
            class="mb-0"
          />
        </div>
        <div class="col-6">
          <base-checkbox v-model="activeItem.statut" class="mb-3" label="Actif" />
          <legend class="w-auto px-2 fs-6 mb-2">Propriétés</legend>
          <fieldset class="border rounded p-3 mb-3">
            <base-checkbox
              v-if="activeItem.type !== 3"
              v-model="activeItem.est_attribuable"
              label="Est attribuable"
            />
            <base-checkbox
              v-if="activeItem.type !== 3"
              v-model="activeItem.est_taillee"
              label="Possède une taille"
            />
            <base-checkbox v-model="activeItem.a_batterie" class="mb-0" label="A une batterie" />
            <base-checkbox
              v-if="activeItem.type !== 3"
              v-model="activeItem.est_numerote"
              :class="activeItem.est_numerote ? 'mb-3' : 'mb-0'"
              label="Est numéroté"
            />
            <base-input
              v-if="activeItem.est_numerote"
              v-model="activeItem.prefix"
              label="Préfix (numérotation)"
              :error="errors['prefix']"
              class="mb-3"
            />
            <base-checkbox v-model="activeItem.est_perimable" class="mb-0" label="Est périmable" />
            <base-checkbox
              v-if="estMaterielIntervention"
              v-model="activeItem.disponible_intervention"
              class="mb-0"
              label="Disponible en intervention"
            />
          </fieldset>
          <template v-if="activeItem.type === 1">
            <legend class="w-auto px-2 fs-6 mb-2">Tuyau</legend>
            <fieldset class="border rounded p-3">
              <base-input
                v-model="activeItem.tuyau.longeur"
                label="Longeur (m)"
                type="number"
                placeholder="20"
                required
                :error="errors['longeur']"
                class="mb-3"
              />
              <base-select
                v-model="activeItem.tuyau.tuyau_diametre_id"
                label="Diamètre"
                class="mb-3"
                :options="diametreStore.liste"
                display-key="diametre"
                :required="true"
              />
              <base-select
                v-model="activeItem.tuyau.separement"
                label="Roulé"
                class="mb-0"
                :options="[
                  { id: true, designation: 'Séparément' },
                  { id: false, designation: 'Dévidoire' },
                ]"
                :required="true"
              />
            </fieldset>
          </template>
          <template v-if="activeItem.a_batterie">
            <legend class="w-auto px-2 fs-6 mb-2">Batterie</legend>
            <fieldset class="border rounded p-3">
              <base-input
                v-model="activeItem.batterie.nombre"
                label="Nombre"
                type="number"
                min="1"
                required
                :error="errors['nombre']"
                class="mb-3"
              />
              <base-select
                v-model="activeItem.batterie.batterie_type_id"
                label="Modèle"
                class="mb-0"
                :options="batterieStore.liste"
                display-key="nom"
                :required="true"
              />
            </fieldset>
          </template>
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ activeItem.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
