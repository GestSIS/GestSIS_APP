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

// Liste proposée à l'ajout (ModalInterventionMateriel)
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

const hasEditPermission = useHasPermission(permissions.INTERVENTION.MODIFICATION);

const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const newMateriel = () => showModal("ModalInterventionMateriel");

const editMateriel = (materielId) =>
  showModal({
    component: "ModalInterventionMateriel",
    data: interventionStore.active.materiels.find((m) => m.id == materielId),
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

// Colonne affichée seulement si un matériel de l'intervention a des heures
const showHours = computed(() =>
  interventionStore.active.materiels?.some(
    (m) => m.a_heures_utilisation || m.heures_utilisation != null,
  ),
);
const fields = computed(() => [
  { title: "Matériel", key: "designation" },
  { title: "Quantité", key: "quantite" },
  { title: "Unité", key: "unite_abreviation" },
  ...(showHours.value ? [{ title: "Heures d'utilisation", key: "heures_utilisation" }] : []),
  { title: "Actions", slot: "actions" },
]);
</script>

<template>
  <div class="col-xs-12 col-lg-6">
    <base-card title="Matériel consommable et en prêt">
      <template #header>
        <button v-if="hasEditPermission" type="button" class="btn btn-primary" @click="newMateriel">
          Ajouter du matériel
        </button>
      </template>
      <template #body-table>
        <base-table
          :loading="loading"
          :fields="fields"
          :data="interventionStore.active.materiels"
          :selectable="true"
          no-data="Aucun matériel consommable ou en prêt"
        >
          <template #actions="{ rowData }">
            <div class="d-flex justify-content-center">
              <button
                aria-label="Modifier"
                type="button"
                class="btn btn-outline-primary border-0"
                @click="editMateriel(rowData.id)"
              >
                <font-awesome-icon :icon="['far', 'edit']" />
              </button>
              <button
                aria-label="Supprimer"
                :disabled="isSubmitting"
                type="button"
                class="btn btn-outline-danger border-0"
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
