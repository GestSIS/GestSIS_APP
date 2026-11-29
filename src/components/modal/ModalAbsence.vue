<script setup>
import { computed, reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useAbsenceStore } from "../../stores/absence/Absence.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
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
  sapeur_id: null,
  ...data,
});

const sapeurStore = useSapeurStore();
const absenceStore = useAbsenceStore();
const sapeurs = computed(() => sapeurStore.liste.filter((s) => s.statut_sapeur === STATUT.ACTIF));

const { closeModal } = useModalStore();

const save = async () => {
  const action = form?.id ? "updateAbsence" : "addAbsence";
  const { ok } = await submit(
    () => absenceStore[action](form),
    "Impossible d'ajouter cette absence",
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form?.id ? "Modifier" : "Ajouter" }} une absence</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-select
        v-model="form.sapeur_id"
        :required="true"
        :disabled="!!form?.id"
        placeholder="<sapeur>"
        class="mb-3"
        label="Sapeur"
        display-key="nom_prenom"
        :options="sapeurs"
      />
      <base-input
        v-model="form.debut"
        label="Départ"
        required
        :max="form.fin"
        type="date"
        :error="errors['debut']"
        class="mb-3"
      />
      <base-input
        v-model="form.fin"
        label="Retour"
        required
        :min="form.debut"
        type="date"
        :error="errors['fin']"
        class="mb-3"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form?.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
