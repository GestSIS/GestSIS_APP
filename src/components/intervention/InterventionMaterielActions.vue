<script setup>
import { useModalStore } from "../../stores/common/Modal.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useSubmit } from "../../composables/useSubmit.js";

// materiel : ligne de matériel de l'intervention, ancien matériel ou type
const { materiel } = defineProps({
  materiel: {
    type: Object,
    required: true,
  },
});

const interventionStore = useInterventionStore();
const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const edit = () => showModal({ component: "ModalInterventionMateriel", data: materiel });

const remove = async () => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce matériel ?",
      "Attention, la suppression d'un matériel est irréversible ! Toutes les données de ce matériel seront perdues !",
    )
  ) {
    await submit(
      () => interventionStore.removeInterventionMateriel(materiel.intervention_id, materiel.id),
      "Erreur lors de la suppression du matériel.",
      "Matériel supprimé.",
    );
  }
};
</script>

<template>
  <div class="d-flex justify-content-center">
    <button
      aria-label="Modifier"
      type="button"
      class="btn btn-outline-primary border-0"
      @click="edit"
    >
      <font-awesome-icon :icon="['far', 'edit']" />
    </button>
    <button
      aria-label="Supprimer"
      :disabled="isSubmitting"
      type="button"
      class="btn btn-outline-danger border-0"
      @click="remove"
    >
      <font-awesome-icon :icon="['far', 'trash-alt']" />
    </button>
  </div>
</template>
