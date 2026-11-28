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

const listePhaseType = computed(() => phaseTypeStore.liste);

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
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} une phase</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
      <div class="row">
        <div class="sm:col-6 xl:col-6 mb-5">
          <div class="mb-5">
            <label for="m-int-date-debut">Début de la phase</label>
            <div class="input-group input-group-sm">
              <div class="input-group-text">
                <font-awesome-icon :icon="['far', 'calendar-alt']" />
              </div>
              <!-- // TODO: Migrate to datetime-local -->
              <input
                id="m-int-date-debut"
                v-model="form.date"
                class="form-control form-control-sm"
                :class="{ 'is-invalid': errors['debut'] }"
                type="date"
                required
                :min="data.min.slice(0, 10)"
                :max="data.max.slice(0, 10)"
                name="date_debut"
              />
            </div>
          </div>
        </div>
        <div class="sm:col-6 xl:col-6">
          <div class="mb-5">
            <label for="m-int-heure_debut">Heure</label>
            <div class="input-group input-group-sm">
              <div class="input-group-text">
                <font-awesome-icon :icon="['far', 'clock']" />
              </div>
              <input
                id="m-int-heure_debut"
                v-model="form.heure"
                required
                type="time"
                class="form-control form-control-sm"
                :class="{ 'is-invalid': errors['debut'] }"
                name="heure_debut"
                step="900"
                @focusout="roundHour"
              />
            </div>
          </div>
        </div>
      </div>
      <base-select
        v-model="form.phase_type_id"
        :required="true"
        class="mb-5"
        :class="{ 'is-invalid': errors['phase_type_id'] }"
        label="Type"
        :options="listePhaseType"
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
