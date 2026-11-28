<script setup>
import { computed, ref, watchEffect } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useGradeStore } from "../../stores/sapeur/Grade.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useModalStore } from "../../stores/common/Modal.js";
import permissions from "/src/composables/permissions.js";
import { useSubmit } from "../../composables/useSubmit.js";

const sapeurStore = useSapeurStore();
const gradeStore = useGradeStore();
const loading = ref(true);

watchEffect(async () => {
  loading.value = true;
  await sapeurStore.fetchSapeurGrades(sapeurStore.active.id);
  loading.value = false;
});
await gradeStore.fetchGrades();

const activeSapeurGrades = computed(() =>
  sapeurStore.active.grades
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((g) => ({
      ...g,
      designation: gradeStore.liste.find((grade) => grade.id == g.grade_id)?.designation,
    })),
);
const hasEditPermission = useHasPermission(permissions.SAPEUR.MODIFICATION);

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const newGrade = () => showModal("ModalSapeurPromotion");
const editGrade = (grade) => showModal({ component: "ModalSapeurPromotion", data: grade });
const supprimerGrade = async (grade) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce grade ?",
      "Attention, la suppression d'un grade est irréversible ! Toutes les données de ce grade seront perdues !",
    )
  ) {
    await submit(
      () => sapeurStore.removeSapeurGrade(grade?.id),
      "Erreur lors de la suppression du grade.",
      "Grade supprimé.",
    );
  }
};

const fields = [
  { title: "Date", key: "date", type: Date },
  { title: "Désignation", key: "designation" },
  { title: "Remarques", key: "remarque" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <base-card title="Promotions">
    <template #header>
      <button
        v-if="hasEditPermission"
        type="button"
        class="btn-solid theme-primary"
        @click="newGrade"
      >
        Ajouter une promotion
      </button>
    </template>
    <template #body-table>
      <base-table
        :loading="loading"
        :fields="fields"
        :data="activeSapeurGrades"
        no-data="Aucun grade"
      >
        <template #actions="{ rowData }">
          <button
            v-if="hasEditPermission"
            aria-label="Modifier"
            type="button"
            class="btn-sm btn-outline theme-primary border-0"
            @click="editGrade(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
          <button
            aria-label="Supprimer"
            :disabled="isSubmitting"
            v-if="hasEditPermission"
            type="button"
            class="btn-sm btn-outline theme-danger border-0"
            @click="supprimerGrade(rowData)"
          >
            <font-awesome-icon :icon="['far', 'trash-alt']" />
          </button>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
