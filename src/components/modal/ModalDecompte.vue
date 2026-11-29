<script setup>
import { computed, ref } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useImputationStore } from "../../stores/comptabilite/Imputation.js";
import { useDecompteStore } from "../../stores/comptabilite/Decompte.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { callback, data } = defineProps({
  callback: {
    type: Function,
    default: () => {},
  },
  data: {
    type: Object,
    default: () => {},
  },
});

const config = ref({
  mode: "genererDecompte",
});
const params = ref({
  sapeurIds: [],
  date: new Date().toJSON().slice(0, 10),
  designation: "",
  exercice_comptable_id: null,
  sapeur_id: null,
  exercice_id: null,
  deduction: false,

  // Types d'écritures
  ecrituresAmende: false,
  ecrituresAnnuel: true,
  ecrituresCours: true,
  ecrituresDivers: true,
  ecrituresTravail: true,
  ecrituresExercice: true,
  ecrituresIntervention: true,
});

const decompteStore = useDecompteStore();
const exerciceComptableStore = useExerciceComptableStore();
const listeExerciceComptable = computed(() => exerciceComptableStore.liste);
const activeExerciceComptableId = computed(() => exerciceComptableStore.activeId);

if (data.remount) {
  config.value = data.state.config;
  params.value = data.state.params;
} else {
  params.value.exercice_comptable_id = activeExerciceComptableId.value;
  params.value.sapeur_id = data?.sapeurId;
  params.value.exercice_id = data?.exerciceId;
  params.value.designation = `Décompte ${data?.designation ?? ""}`;

  config.value.mode = params.value.sapeur_id
    ? "sapeur"
    : params.value.exercice_id
      ? "exercice"
      : "annuel";
}

const { closeModal, showModal } = useModalStore();
const { errors, isSubmitting, submit } = useSubmit();

// Pas de ModalChargement : elle remplacerait cette modale et le formulaire serait perdu en cas d'erreur
const creer = async () => {
  const action =
    config.value.mode === "sapeur"
      ? decompteStore.genererDecompteSapeur
      : config.value.mode === "exercice"
        ? decompteStore.genererDecompteExercice
        : decompteStore.genererDecompteAnnuel;
  const { ok } = await submit(() => action(params.value), "Erreur lors de la création du décompte");
  if (ok && ((await callback()) ?? true)) {
    closeModal();
  }
};

const select = () => {
  const save = {
    callback,
    data: {
      ...data,
      remount: true,
      state: { config: { ...config.value }, params: { ...params.value } },
    },
  };
  showModal({
    component: "ModalSapeurSelect",
    size: 1,
    callback: (res) => {
      if (res) {
        save.data.state.params.sapeurIds = res.tous;
      }
      showModal({
        component: "ModalDecompte",
        callback: save.callback,
        data: save.data,
      });
      return Promise.resolve(false);
    },
    data: {
      ids: params.value.sapeurIds.slice(0),
    },
  });
};

const resetSelection = () => {
  params.value.sapeurIds = [];
};
</script>

<template>
  <form @submit.prevent="creer">
    <div class="modal-header">
      <h5 class="modal-title">Paramètres pour le décompte</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="params.designation"
        label="Désignation"
        required
        :disabled="params.exercice_id || params.sapeur_id"
        :error="errors['designation']"
        class="mb-3"
      />
      <base-select
        v-if="!params.exercice_id"
        v-model="params.exercice_comptable_id"
        :required="true"
        class="mb-3"
        :error="errors['exercice_comptable_id']"
        label="Exercice comptable id"
        :options="listeExerciceComptable"
      />
      <base-input
        v-model="params.date"
        label="Date"
        required
        type="date"
        :error="errors['date']"
        class="mb-3"
      />
      <div v-if="config.mode === 'annuel'" class="mb-3">
        <label>Sélection des écritures</label>
        <base-checkbox v-model="params.ecrituresExercice" switch label="Exercices &amp; séances" />
        <base-checkbox v-model="params.ecrituresIntervention" switch label="Interventions" />
        <base-checkbox v-model="params.ecrituresCours" switch label="Cours" />
        <base-checkbox v-model="params.ecrituresTravail" switch label="Fiches de travail" />
        <base-checkbox v-model="params.ecrituresDivers" switch label="Ecritures diverses" />
        <base-checkbox
          v-model="params.ecrituresAnnuel"
          switch
          label="Indemnités et frais annuels"
        />
        <base-checkbox v-model="params.ecrituresAmende" switch label="Amendes" />
      </div>
      <hr v-if="!params.exercice_id" />
      <div v-if="!params.exercice_id" class="mb-3">
        <h5>Sélection des sapeurs</h5>
        <base-input
          :model-value="
            params.sapeurIds.length <= 0
              ? 'Tous les sapeurs'
              : params.sapeurIds.length + ' sapeurs sélectionnés'
          "
          aria-label="Sapeurs sélectionnés"
          disabled
          class="mb-3"
        >
          <template #prepend>
            <button type="button" class="btn btn-outline-primary" @click="select">Sélection</button>
          </template>
          <template #append>
            <button type="button" class="btn btn-outline-danger" @click="resetSelection">
              Reset
            </button>
          </template>
        </base-input>
      </div>

      <base-checkbox
        v-if="params.exercice_id"
        class="mb-3"
        v-model="params.deduction"
        label="Déduction"
      />
    </div>
    <div class="modal-footer">
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">Créer</button>
      <button type="button" class="btn btn-outline-secondary" @click="closeModal">Annuler</button>
    </div>
  </form>
</template>
