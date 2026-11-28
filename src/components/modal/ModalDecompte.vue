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
    <div class="dialog-header">
      <h5 class="dialog-title">Paramètres pour le décompte</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="m-designation">Désignation</label>
        <input
          id="m-designation"
          v-model="params.designation"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['designation'] }"
          name="designation"
          :disabled="params.exercice_id || params.sapeur_id"
        />
      </div>
      <base-select
        v-if="!params.exercice_id"
        v-model="params.exercice_comptable_id"
        :required="true"
        class="mb-5"
        :class="{ 'is-invalid': errors['exercice_comptable_id'] }"
        label="Exercice comptable id"
        :options="listeExerciceComptable"
      />
      <div class="mb-5">
        <label for="m-date">Date</label>
        <input
          id="m-date"
          v-model="params.date"
          required
          type="date"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['date'] }"
          name="date"
        />
      </div>
      <div v-if="config.mode === 'annuel'" class="mb-5">
        <label>Sélection des écritures</label>
        <div class="form-field">
          <div class="switch">
            <input
              role="switch"
              switch
              id="ecritures-exercice"
              v-model="params.ecrituresExercice"
              type="checkbox"
            />
          </div>
          <label for="ecritures-exercice">Exercices &amp; séances</label>
        </div>
        <div class="form-field">
          <div class="switch">
            <input
              role="switch"
              switch
              id="ecritures-intervention"
              v-model="params.ecrituresIntervention"
              type="checkbox"
            />
          </div>
          <label for="ecritures-intervention">Interventions</label>
        </div>
        <div class="form-field">
          <div class="switch">
            <input
              role="switch"
              switch
              id="ecritures-cours"
              v-model="params.ecrituresCours"
              type="checkbox"
            />
          </div>
          <label for="ecritures-cours">Cours</label>
        </div>
        <div class="form-field">
          <div class="switch">
            <input
              role="switch"
              switch
              id="ecritures-travail"
              v-model="params.ecrituresTravail"
              type="checkbox"
            />
          </div>
          <label for="ecritures-travail">Fiches de travail</label>
        </div>
        <div class="form-field">
          <div class="switch">
            <input
              role="switch"
              switch
              id="ecritures-divers"
              v-model="params.ecrituresDivers"
              type="checkbox"
            />
          </div>
          <label for="ecritures-divers">Ecritures diverses</label>
        </div>
        <div class="form-field">
          <div class="switch">
            <input
              role="switch"
              switch
              id="ecritures-annuel"
              v-model="params.ecrituresAnnuel"
              type="checkbox"
            />
          </div>
          <label for="ecritures-annuel">Indemnités et frais annuels</label>
        </div>
        <div class="form-field">
          <div class="switch">
            <input
              role="switch"
              switch
              id="ecritures-amende"
              v-model="params.ecrituresAmende"
              type="checkbox"
            />
          </div>
          <label for="ecritures-amende">Amendes</label>
        </div>
      </div>
      <hr v-if="!params.exercice_id" />
      <div v-if="!params.exercice_id" class="mb-5">
        <h5>Sélection des sapeurs</h5>
        <div class="input-group mb-5">
          <button type="button" class="btn-outline theme-primary" @click="select">Sélection</button>
          <input
            type="text"
            disabled
            class="form-control"
            :value="
              params.sapeurIds.length <= 0
                ? 'Tous les sapeurs'
                : params.sapeurIds.length + ' sapeurs sélectionnés'
            "
          />
          <button type="button" class="btn-outline theme-danger" @click="resetSelection">
            Reset
          </button>
        </div>
      </div>

      <div v-if="params.exercice_id" class="mb-5">
        <div class="form-field">
          <input
            id="m-sap-cotisation_avs"
            v-model="params.deduction"
            type="checkbox"
            class="check"
          />
          <label for="m-sap-cotisation_avs">Déduction</label>
        </div>
      </div>
    </div>
    <div class="dialog-footer">
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">Créer</button>
      <button type="button" class="btn-outline theme-secondary" @click="closeModal">Annuler</button>
    </div>
  </form>
</template>
