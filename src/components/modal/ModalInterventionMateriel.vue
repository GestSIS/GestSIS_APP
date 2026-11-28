<script setup>
import { computed, reactive } from "vue";
import { useMaterielStore } from "../../stores/intervention/Materiel.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const materielStore = useMaterielStore();
const interventionStore = useInterventionStore();

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  intervention_id: interventionStore.active.id,
  ...data,
});

const listeMateriels = computed(() => {
  // En modification le choix du matériel est verrouillé : liste complète pour que le matériel courant reste affiché
  if (form.id) {
    return materielStore.liste;
  }
  // En ajout, ne proposer que les matériels pas encore attribués à l'intervention
  const dejaAttribues = new Set(interventionStore.active.materiels.map((m) => m.materiel_id));
  return materielStore.liste.filter((m) => !dejaAttribues.has(m.id));
});

const { closeModal } = useModalStore();

const save = async () => {
  const { ok } = await submit(() =>
    form.id
      ? interventionStore.editInterventionMateriel(form)
      : interventionStore.addInterventionMateriel(form),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} du materiel</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
      <base-select
        v-model="form.materiel_id"
        class="mb-5"
        :class="{ 'is-invalid': errors['materiels.0.materiel_id'] }"
        label="Matériel"
        :options="listeMateriels"
        :disabled="form.id"
        :required="true"
      />
      <div class="mb-5">
        <label for="remarque">Quantité</label>
        <input
          id="remarque"
          v-model="form.quantite"
          min="1"
          required
          type="number"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['materiels.0.quantite'] }"
        />
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
