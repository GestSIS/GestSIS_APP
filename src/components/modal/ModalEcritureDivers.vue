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
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} une écriture</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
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

      <base-select
        v-model="form.sapeur_id"
        :required="true"
        class="mb-5"
        :class="{ 'is-invalid': errors['sapeur_id'] }"
        label="Sapeur"
        display-key="nom_prenom"
        :options="sapeurs"
      />
      <div class="mb-5">
        <label for="date">Date</label>
        <input
          id="date"
          v-model="form.date"
          required
          type="date"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['date'] }"
        />
      </div>
      <base-select
        v-model="form.type_unite_id"
        :required="true"
        class="mb-5"
        :class="{ 'is-invalid': errors['type_unite_id'] }"
        label="Unité"
        display-key="unite"
        :options="unites"
      />
      <div class="row">
        <div v-if="activeUnite?.comptable" class="mb-5 col-4">
          <label for="quantite">Quantité</label>
          <div class="input-group input-group-sm">
            <input
              id="quantite"
              v-model="form.quantite"
              required
              type="number"
              step=".01"
              class="form-control form-control-sm"
              :class="{ 'is-invalid': errors['tarif'] }"
            />
            <span class="input-group-text">{{ activeUnite.abreviation }}</span>
          </div>
        </div>
        <div class="mb-5 col-4" :class="activeUnite?.comptable ? 'col-4' : 'col-12'">
          <label for="tarif">Tarif</label>
          <div class="input-group input-group-sm">
            <input
              id="tarif"
              v-model="form.tarif"
              required
              type="number"
              step=".05"
              class="form-control form-control-sm"
              :class="{ 'is-invalid': errors['tarif'] }"
            />
            <span class="input-group-text">CHF</span>
          </div>
        </div>
        <div
          v-if="activeUnite?.comptable"
          class="mb-5 col-4"
          :class="activeUnite?.comptable ? 'col-4' : 'col-12'"
        >
          <label for="total">Total</label>
          <div class="input-group input-group-sm">
            <input
              id="total"
              type="text"
              readonly
              :value="form?.quantite * form?.tarif || 0"
              class="form-control form-control-sm"
              :class="{ 'is-invalid': errors['tarif'] }"
            />
            <span class="input-group-text">CHF</span>
          </div>
        </div>
      </div>
      <base-select
        v-model="form.compte_id"
        :required="true"
        class="mb-5"
        :class="{ 'is-invalid': errors['compte_id'] }"
        label="Compte"
        display-key="label"
        :options="comptes"
      />
      <base-select
        v-model="form.type"
        :required="true"
        class="mb-5"
        :class="{ 'is-invalid': errors['type'] }"
        label="Type d'écriture"
        :options="types"
      />
      <base-select
        v-model="form.ecriture_categorie_id"
        :required="true"
        class="mb-5"
        :class="{ 'is-invalid': errors['ecriture_categorie_id'] }"
        label="Catégorie comptable"
        :options="categories"
      />
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
