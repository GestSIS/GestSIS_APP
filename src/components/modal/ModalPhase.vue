<script setup>
import { usePhaseTypeStore } from "../../stores/intervention/PhaseType.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { toDateInputValue, toDateTimeLocalValue } from "../../tools/index.js";
import { formatTime } from "../../tools/formatters.js";
import { computed, reactive } from "vue";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const phaseTypeStore = usePhaseTypeStore();
const interventionStore = useInterventionStore();

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  date: null,
  heure: null,
  ...data,
});

const listePhaseType = computed(() =>
  phaseTypeStore.liste.map((phaseType) => ({
    ...phaseType,
    designation: phaseType.designation.charAt(0).toUpperCase() + phaseType.designation.slice(1),
  })),
);

const min = toDateTimeLocalValue(data.min);

if (form.debut === null && form.id) {
  form.debut2 = min;
} else {
  form.date = toDateInputValue(form.debut);
  form.heure = formatTime(form.debut) || null;
}

const { closeModal } = useModalStore();

const roundTime = (time, minutesToRound) => {
  let [hours, minutes] = time.split(":");
  hours = parseInt(hours);
  minutes = parseInt(minutes);

  // Convert hours and minutes to time in minutes
  time = hours * 60 + minutes;

  let rounded = Math.round(time / minutesToRound) * minutesToRound;
  let rHr = "" + Math.floor(rounded / 60);
  let rMin = "" + (rounded % 60);

  return rHr.padStart(2, "0") + ":" + rMin.padStart(2, "0");
};
const roundHour = () => {
  form.heure = roundTime(form.heure, 15);
};
const save = async () => {
  if (!form.heure || !form.date) {
    errors.value = { ...errors.value, debut: "Données invalide" };
  }
  form.debut = form.date + " " + form.heure.slice(0, 5);

  const { ok } = await submit(async () => {
    if (form.id) {
      await interventionStore.editPhase({
        ...form,
        debut2: undefined,
      });
    } else {
      await interventionStore.addPhase({
        ...form,
        debut2: undefined,
      });
    }
  });
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} une phase</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <div class="row">
        <div class="col-sm-6 col-xl-6">
          <base-input
            v-model="form.date"
            label="Début de la phase"
            type="date"
            required
            :min="data.min.slice(0, 10)"
            :max="data.max.slice(0, 10)"
            :error="errors['debut']"
            class="mb-3"
          >
            <template #prepend-text>
              <font-awesome-icon :icon="['far', 'calendar-alt']" />
            </template>
          </base-input>
        </div>
        <div class="col-sm-6 col-xl-6">
          <base-input
            v-model="form.heure"
            label="Heure"
            required
            type="time"
            step="900"
            @focusout="roundHour"
            :error="errors['debut']"
            class="mb-3"
          >
            <template #prepend-text>
              <font-awesome-icon :icon="['far', 'clock']" />
            </template>
          </base-input>
        </div>
      </div>
      <base-select
        v-model="form.phase_type_id"
        :required="true"
        class="mb-3"
        :error="errors['phase_type_id']"
        label="Type"
        :options="listePhaseType"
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
