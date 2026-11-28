<script setup>
import { useModalStore } from "../../stores/common/Modal.js";
import { useGradeStore } from "../../stores/sapeur/Grade.js";
import { computed } from "vue";
import { useSubmit } from "../../composables/useSubmit.js";

const gradeStore = useGradeStore();
await gradeStore.fetchGrades();

const fields = [
  { title: "Tri", key: "tri" },
  { title: "Abréviation", key: "abreviation" },
  { title: "Désignation", key: "designation" },
  { title: "Groupe", key: "groupeDesignation" },
  { title: "Actions", slot: "actions" },
];

const listeGrade = computed(() =>
  gradeStore.liste
    .map((g) => ({
      ...g,
      groupeDesignation: {
        1: "Officier",
        2: "Sous-Officier",
        3: "Sapeur",
      }[g?.groupe ?? 0],
    }))
    .sort((a, b) => b.tri - a.tri),
);

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const ajoutGrade = () => showModal({ component: "ModalGrade", data: {} });
const updateGrade = (grade) => showModal({ component: "ModalGrade", data: { ...grade } });
const deleteGrade = async (grade) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce grade ?",
      "Attention, la suppression d'un grade est irréversible !",
    )
  ) {
    await submit(
      () => gradeStore.removeGrade(grade.id),
      "Erreur lors de la suppression",
      "Grade supprimé.",
    );
  }
};
</script>

<template>
  <base-card title="Grades">
    <template #header>
      <button type="button" class="btn-solid theme-primary" @click="ajoutGrade()">
        Ajouter un grade
      </button>
    </template>
    <template #body-table>
      <base-table :data="listeGrade" :fields="fields" no-data="Aucun grade" :selectable="true">
        <template #actions="{ rowData }">
          <button
            aria-label="Modifier"
            type="button"
            class="btn-sm btn-outline theme-primary border-0"
            @click="updateGrade(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
          <button
            aria-label="Supprimer"
            :disabled="isSubmitting"
            type="button"
            class="btn-sm btn-outline theme-danger border-0"
            @click="deleteGrade(rowData)"
          >
            <font-awesome-icon :icon="['far', 'trash-alt']" />
          </button>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
