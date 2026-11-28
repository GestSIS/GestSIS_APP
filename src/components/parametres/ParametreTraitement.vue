<script setup>
import { useInterventionTraitementStore } from "../../stores/intervention/InterventionTraitement.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { computed } from "vue";
import { useSubmit } from "../../composables/useSubmit.js";

const traitementStore = useInterventionTraitementStore();
await traitementStore.fetchTraitements();

const fields = [
  { title: "Tri", key: "tri" },
  { title: "Désignation", key: "designation" },
  { title: "Actions", slot: "actions" },
];

const listeTraitement = computed(() => traitementStore.liste.slice().sort((a, b) => a.tri - b.tri));

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const ajoutTraitement = () => showModal({ component: "ModalInterventionTraitement", data: {} });

const updateTraitement = (traitement) =>
  showModal({
    component: "ModalInterventionTraitement",
    data: { ...traitement },
  });

const deleteTraitement = async (traitement) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce traitement ?",
      "Attention, la suppression d'un traitement est irréversible !",
    )
  ) {
    await submit(
      () => traitementStore.removeTraitement(traitement.id),
      "Erreur lors de la suppression",
      "Traitement supprimé.",
    );
  }
};
</script>

<template>
  <base-card title="Traitement">
    <template #header>
      <button type="button" class="btn-solid theme-primary" @click="ajoutTraitement()">
        Ajouter un traitement
      </button>
    </template>
    <template #body-table>
      <base-table
        :data="listeTraitement"
        :fields="fields"
        no-data="Aucun traitement"
        :selectable="true"
      >
        <template #actions="{ rowData }">
          <button
            aria-label="Modifier"
            type="button"
            class="btn-sm btn-outline theme-primary border-0"
            @click="updateTraitement(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
          <button
            aria-label="Supprimer"
            :disabled="isSubmitting"
            type="button"
            class="btn-sm btn-outline theme-danger border-0"
            @click="deleteTraitement(rowData)"
          >
            <font-awesome-icon :icon="['far', 'trash-alt']" />
          </button>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
