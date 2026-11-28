<script setup>
import { computed, reactive, ref } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "../../tools/index.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { STATUT } from "../../tools/sapeur.js";

const responsableOptions = [
  { value: "aucun", label: "Aucun" },
  { value: "sapeur_id", label: "Sapeur" },
  { value: "sapeur", label: "Externe au SIS" },
];

const sapeurStore = useSapeurStore();
const interventionStore = useInterventionStore();
sapeurStore.fetchSapeurs();

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  intervention_id: interventionStore.active.id,
  ...data.jalon,
  date_time2: toDateTimeLocalValue(data.jalon.date_time),
});
const min = toDateTimeLocalValue(data.min);
const max = toDateTimeLocalValue(data.max);

const responsableMode = ref(
  data?.jalon?.sapeur_id ? "sapeur_id" : data?.jalon?.sapeur ? "sapeur" : "aucun",
);
const listeSapeurs = computed(() =>
  sapeurStore.liste.filter((s) => s.statut_sapeur === STATUT.ACTIF),
);

const { closeModal } = useModalStore();

const save = async () => {
  // Format back dates to SQL Format
  form.date_time = fromDateTimeLocalValue(form.date_time2);

  if (responsableMode.value == "sapeur") {
    delete form.sapeur_id;
    if (!form.sapeur) {
      errors.value["jalons.0.sapeur"] = "Manquant";
      return;
    }
  } else if (responsableMode.value == "sapeur_id") {
    delete form.sapeur;
    if (!form.sapeur_id) {
      errors.value["jalons.0.sapeur_id"] = "Manquant";
      return;
    }
  } else {
    form.sapeur_id = null;
    form.sapeur = null;
  }

  const { ok } = await submit(() =>
    form.id
      ? interventionStore.editInterventionJalon(form)
      : interventionStore.addInterventionJalon(form),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <div>
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} un jalon</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="heure">Heure</label>
        <input
          id="heure"
          v-model="form.date_time2"
          type="datetime-local"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['jalons.0.date_time'] }"
          :min="min"
          :max="max"
        />
      </div>
      <div class="mb-5">
        <label for="titre">Titre</label>
        <input
          id="titre"
          v-model="form.titre"
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['jalons.0.titre'] }"
        />
      </div>
      <div class="mb-5">
        <label class="form-label d-block">Responsable</label>
        <base-radio
          v-model="responsableMode"
          button-style
          size="sm"
          label="Responsable"
          :options="responsableOptions"
        />
      </div>
      <base-select
        v-if="responsableMode == 'sapeur_id'"
        v-model="form.sapeur_id"
        class="mb-5"
        :class="{ 'is-invalid': errors['jalons.0.sapeur_id'] }"
        display-key="nom_prenom"
        :options="listeSapeurs"
      />
      <div v-if="responsableMode == 'sapeur'" class="mb-5">
        <input
          v-model="form.sapeur"
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['jalons.0.sapeur'] }"
        />
      </div>
      <div class="mb-5">
        <label for="description">Description</label>
        <textarea
          id="description"
          v-model="form.description"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['jalons.0.description'] }"
        ></textarea>
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal()">Fermer</button>
      <button
        :disabled="isSubmitting"
        type="button"
        class="btn-solid theme-primary"
        @click="save()"
      >
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </div>
</template>
