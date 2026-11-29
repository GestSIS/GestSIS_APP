<script setup>
import { computed, reactive } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useEcritureCategorieStore } from "../../stores/comptabilite/EcritureCategorie.js";
import { useImputationStore } from "../../stores/comptabilite/Imputation.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { STATUT } from "../../tools/sapeur.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  quantite: 0,
  tarif: 0,
  type_unite_id: 1,
  type: 0,
  module: 0,
  ...data,
});

const types = [
  { id: 0, designation: "Autre" },
  { id: 1, designation: "Solde" },
  { id: 2, designation: "Indemnité" },
  { id: 3, designation: "Frais forfaitaire" },
  { id: 4, designation: "Frais effectif" },
];

const sapeurStore = useSapeurStore();
const exerciceComptableStore = useExerciceComptableStore();
const compteStore = useCompteStore();
const ecritureCategorieStore = useEcritureCategorieStore();
const imputationStore = useImputationStore();
const uniteStore = useUniteStore();
const sapeurs = computed(() =>
  sapeurStore.liste.filter(
    (s) => s.statut_sapeur === STATUT.ACTIF || s.statut_civil === STATUT.ACTIF,
  ),
);
const comptes = computed(() => compteStore.liste);
const unites = computed(() => uniteStore.liste);
const categories = computed(() => ecritureCategorieStore.liste);
const activeExerciceComptableId = computed(() => exerciceComptableStore.activeId);

const activeUnite = computed(() => unites.value.find((u) => u.id == form.type_unite_id));

form.exercice_comptable_id = form.exercice_comptable_id ?? activeExerciceComptableId.value;

const { closeModal } = useModalStore();

const save = async () => {
  if (!activeUnite.value?.comptable) {
    form.quantite = 1;
  }
  form.total = Math.round(form?.tarif * form?.quantite * 20) / 20;

  const action =
    (form.id || 0) === 0 ? imputationStore.addEcriture : imputationStore.updateEcriture;
  const { ok } = await submit(() => action(form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} une écriture</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="form.designation"
        label="Désignation"
        required
        :error="errors['designation']"
        class="mb-3"
      />

      <base-select
        v-model="form.sapeur_id"
        :required="true"
        class="mb-3"
        :error="errors['sapeur_id']"
        label="Sapeur"
        display-key="nom_prenom"
        :options="sapeurs"
      />
      <base-input
        v-model="form.date"
        label="Date"
        required
        type="date"
        :error="errors['date']"
        class="mb-3"
      />
      <base-select
        v-model="form.type_unite_id"
        :required="true"
        class="mb-3"
        :error="errors['type_unite_id']"
        label="Unité"
        display-key="unite"
        :options="unites"
      />
      <div class="row">
        <div v-if="activeUnite?.comptable" class="col-4">
          <base-input
            v-model="form.quantite"
            label="Quantité"
            required
            type="number"
            step=".01"
            :error="errors['quantite']"
            class="mb-3"
          >
            <template #append-text>
              {{ activeUnite.abreviation }}
            </template>
          </base-input>
        </div>
        <div :class="activeUnite?.comptable ? 'col-4' : 'col-12'" class="col-4">
          <base-input
            v-model="form.tarif"
            label="Tarif"
            required
            type="number"
            step=".05"
            :error="errors['tarif']"
            class="mb-3"
          >
            <template #append-text> CHF </template>
          </base-input>
        </div>
        <div
          v-if="activeUnite?.comptable"
          :class="activeUnite?.comptable ? 'col-4' : 'col-12'"
          class="col-4"
        >
          <base-input
            label="Total"
            readonly
            :model-value="form?.quantite * form?.tarif || 0"
            :error="errors['total']"
            class="mb-3"
          >
            <template #append-text> CHF </template>
          </base-input>
        </div>
      </div>
      <base-select
        v-model="form.compte_id"
        :required="true"
        class="mb-3"
        :error="errors['compte_id']"
        label="Compte"
        display-key="label"
        :options="comptes"
      />
      <base-select
        v-model="form.type"
        :required="true"
        class="mb-3"
        :error="errors['type']"
        label="Type d'écriture"
        :options="types"
      />
      <base-select
        v-model="form.ecriture_categorie_id"
        :required="true"
        class="mb-3"
        :error="errors['ecriture_categorie_id']"
        label="Catégorie comptable"
        :options="categories"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
