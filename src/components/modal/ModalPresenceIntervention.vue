<script setup>
import { computed, ref } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { STATUT } from "../../tools/sapeur.js";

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

const interventionStore = useInterventionStore();

const dateDebutMin = data.min.slice(0, 10);
const dateDebutMax = data.max.slice(0, 10);
const dateFinMin = null;
// if (!activeExerciceComptableId) return
// return (
//   activeInterventionData.value.date_debut ||
//   exerciceComptableDebut.value(
//     activeInterventionData.value.exercice_comptable_id
//   )
// )
const dateFinMax = data.max.slice(0, 10);

const editMode = data.mode === "edit";
const date_debut = ref(data.presence?.debut?.slice(0, 10) ?? dateDebutMin);
const date_fin = ref(data.presence?.fin?.slice(0, 10) ?? dateDebutMin);
const heure_debut = ref(data.presence?.debut?.slice(11, 16));
const heure_fin = ref(data.presence?.fin?.slice(11, 16));
const { errors, isSubmitting, submit } = useSubmit();
const selectedSapeurs = ref(Object.fromEntries(data.sapeurs?.map((s) => [s, true]) ?? []));
const piquet = ref(data.presence?.piquet ?? false);

const sapeurStore = useSapeurStore();
const sapeurs = computed(() => sapeurStore.liste.filter((s) => s.statut_sapeur === STATUT.ACTIF));

const nbSelectedSapeurs = computed(
  () => Object.keys(selectedSapeurs.value).filter((s) => selectedSapeurs.value[s]).length,
);

const { closeModal } = useModalStore();

const roundTime = (time, minutesToRound) => {
  let [hours, minutes] = time.split(":");
  hours = parseInt(hours);
  minutes = parseInt(minutes);

  // Convert hours and minutes to time in minutes
  time = hours * 60 + minutes;

  const rounded = Math.round(time / minutesToRound) * minutesToRound;
  const rHr = "" + Math.floor(rounded / 60);
  const rMin = "" + (rounded % 60);

  return rHr.padStart(2, "0") + ":" + rMin.padStart(2, "0");
};
const roundFin = () => {
  if (heure_fin.value) {
    heure_fin.value = roundTime(heure_fin.value, 15);
  }
};
const roundDebut = () => {
  if (heure_debut.value) {
    heure_debut.value = roundTime(heure_debut.value, 15);
  }
};
const save = async () => {
  const debut = date_debut.value + " " + heure_debut.value;
  const fin = date_fin.value + " " + heure_fin.value;
  if (editMode) {
    const presence = {
      ...data.presence,
      debut,
      fin,
      piquet: piquet.value,
    };
    const { ok } = await submit(() => interventionStore.editPresence(presence));
    if (ok && ((await callback()) ?? true)) {
      closeModal();
    }
  } else {
    let presences = [];
    Object.keys(selectedSapeurs.value)
      .filter((s) => selectedSapeurs.value[s])
      .forEach((s) => {
        presences = [...presences, { sapeur_id: s, debut, fin, piquet: piquet.value }];
      });
    const { ok } = await submit(() => interventionStore.addPresences(presences));
    if (ok && ((await callback()) ?? true)) {
      closeModal();
    }
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">
        {{ editMode ? "Ajouter des présences" : "Modifier une présence" }}
      </h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-checkbox class="mb-3" v-model="piquet" label="Piquet" />
      <div class="row">
        <div class="col-sm-6 col-xl-6">
          <base-input
            v-model="date_debut"
            label="Date de début"
            required
            type="date"
            :min="dateDebutMin"
            :max="dateDebutMax"
            :error="errors['sapeurs.0.debut']"
            class="mb-3"
          >
            <template #prepend-text>
              <font-awesome-icon :icon="['far', 'calendar-alt']" />
            </template>
          </base-input>
        </div>
        <div class="col-sm-6 col-xl-6">
          <base-input
            v-model="heure_debut"
            label="Heure"
            required
            type="time"
            step="900"
            @focusout="roundDebut"
            :error="errors['sapeurs.0.debut']"
            class="mb-3"
          >
            <template #prepend-text>
              <font-awesome-icon :icon="['far', 'clock']" />
            </template>
          </base-input>
        </div>
      </div>
      <div class="row">
        <div class="col-sm-6 col-xl-6">
          <base-input
            v-model="date_fin"
            label="Date de fin"
            required
            :min="dateFinMin"
            :max="dateFinMax"
            type="date"
            :error="errors['sapeurs.0.fin']"
            class="mb-3"
          >
            <template #prepend-text>
              <font-awesome-icon :icon="['far', 'calendar-alt']" />
            </template>
          </base-input>
        </div>
        <div class="col-sm-6 col-xl-6">
          <base-input
            v-model="heure_fin"
            label="Heure"
            required
            type="time"
            step="900"
            @focusout="roundFin"
            :error="errors['sapeurs.0.fin']"
            class="mb-3"
          >
            <template #prepend-text>
              <font-awesome-icon :icon="['far', 'clock']" />
            </template>
          </base-input>
        </div>
      </div>
      <ul v-if="!editMode" class="list-group">
        <li v-for="s in sapeurs" :key="s.id" class="list-group-item">
          <base-checkbox v-model="selectedSapeurs[s.id]" :label="s?.nom_prenom" />
        </li>
      </ul>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button type="submit" class="btn btn-primary" :disabled="!nbSelectedSapeurs || isSubmitting">
        {{ editMode ? "Enregistrer" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
