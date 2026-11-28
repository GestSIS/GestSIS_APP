<script setup>
import { computed, ref, watchEffect } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import permissions from "/src/composables/permissions.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useMaterielStore } from "../../stores/intervention/Materiel.js";
import { useSubmit } from "../../composables/useSubmit.js";

const interventionStore = useInterventionStore();
const materielStore = useMaterielStore();

await materielStore.fetchMateriels();

const { id } = defineProps({
  id: {
    type: String,
    required: true,
  },
});

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await interventionStore.fetchInterventionMateriels(id);
  loading.value = false;
});

const activeMateriels = computed(() =>
  interventionStore.active.materiels.map((m) => ({
    ...m,
    designation: materielStore.liste?.find((mat) => mat.id == m.materiel_id)?.designation,
  })),
);

const hasEditPermission = useHasPermission(permissions.INTERVENTION.MODIFICATION);

const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const newMateriel = () => showModal("ModalInterventionMateriel");

const editMateriel = (materielId) =>
  showModal({
    component: "ModalInterventionMateriel",
    data: activeMateriels.value.find((m) => m.id == materielId),
  });

const supprimerMateriel = async (materielId) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce matériel ?",
      "Attention, la suppression d'un matériel est irréversible ! Toutes les données de ce matériel seront perdues !",
    )
  ) {
    await submit(
      () => interventionStore.removeInterventionMateriel(id, materielId),
      "Erreur lors de la suppression du matériel.",
      "Matériel supprimé.",
    );
  }
};

const fields = [
  { title: "Matériel", key: "designation" },
  { title: "Quantité", key: "quantite" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <div class="col-12 lg:col-6">
    <base-card title="Matériel consommable et en prêt">
      <template #header>
        <button
          v-if="hasEditPermission"
          type="button"
          class="btn-solid theme-primary"
          @click="newMateriel"
        >
          Ajouter du matériel
        </button>
      </template>
      <template #body-table>
        <base-table
          :loading="loading"
          :fields="fields"
          :data="activeMateriels"
          :selectable="true"
          no-data="Aucun matériel consommable ou en prêt"
        >
          <template #actions="{ rowData }">
            <div class="d-flex justify-content-center">
              <button
                aria-label="Modifier"
                type="button"
                class="btn-sm btn-outline theme-primary border-0"
                @click="editMateriel(rowData.id)"
              >
                <font-awesome-icon :icon="['far', 'edit']" />
              </button>
              <button
                aria-label="Supprimer"
                :disabled="isSubmitting"
                type="button"
                class="btn-sm btn-outline theme-danger border-0"
                @click="supprimerMateriel(rowData.id)"
              >
                <font-awesome-icon :icon="['far', 'trash-alt']" />
              </button>
            </div>
          </template>
        </base-table>
      </template>
    </base-card>
  </div>
</template>
