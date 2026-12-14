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

// À l'ajout, selon le type choisi ; en modification, les heures déjà saisies restent visibles
// même si le type ne les demande plus
const showHours = computed(() =>
  form.id
    ? data.a_heures_utilisation || data.heures_utilisation != null
    : materielStore.liste.find((m) => m.id === form.materiel_type_id)?.a_heures_utilisation,
);

// Ne proposer que les matériels pas encore attribués à l'intervention
const listeMateriels = computed(() => {
  const dejaAttribues = new Set(interventionStore.active.materiels.map((m) => m.materiel_type_id));
  return materielStore.liste.filter((m) => !dejaAttribues.has(m.id));
});

const { closeModal } = useModalStore();

const save = async () => {
  if (form.heures_utilisation === "" || !showHours.value) {
    form.heures_utilisation = null;
  }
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
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} du materiel</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-if="form.id"
        :model-value="form.designation"
        label="Matériel"
        disabled
        class="mb-3"
      />
      <base-select
        v-else
        v-model="form.materiel_type_id"
        class="mb-3"
        :error="errors['materiels.0.materiel_type_id']"
        label="Matériel"
        :options="listeMateriels"
        required
      />
      <base-input
        v-model="form.quantite"
        label="Quantité"
        type="number"
        min="1"
        required
        :error="errors['materiels.0.quantite']"
        class="mb-3"
      />
      <base-input
        v-if="showHours"
        v-model="form.heures_utilisation"
        label="Heures d'utilisation (total)"
        type="number"
        min="0"
        step="0.01"
        :error="errors['materiels.0.heures_utilisation']"
        class="mb-3"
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
