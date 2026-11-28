<script setup>
import { useMissionStore } from "../../stores/intervention/Mission.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { computed } from "vue";
import { useSubmit } from "../../composables/useSubmit.js";

const missionStore = useMissionStore();
await missionStore.fetchMissions();

const fields = [
  { title: "Titre", key: "titre" },
  { title: "Actions", slot: "actions" },
];

const listeMission = computed(() => missionStore.liste.slice().sort((a, b) => a.tri - b.tri));

const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const ajoutMission = () => showModal({ component: "ModalMission", data: {} });
const updateMission = (mission) => showModal({ component: "ModalMission", data: { ...mission } });
const deleteMission = async (mission) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cette mission ?",
      "Attention, la suppression d'une mission est irréversible ! Toutes les données de cette mission seront perdues !",
    )
  ) {
    await submit(
      () => missionStore.removeMission(mission.id),
      "Erreur lors de la suppression de la mission.",
      "Mission supprimée.",
    );
  }
};
</script>

<template>
  <base-card title="Mission">
    <template #header>
      <button type="button" class="btn-solid theme-primary" @click="ajoutMission()">
        Ajouter une mission
      </button>
    </template>
    <template #body-table>
      <base-table :data="listeMission" :fields="fields" no-data="Aucune mission" :selectable="true">
        <template #actions="{ rowData }">
          <button
            aria-label="Modifier"
            type="button"
            class="btn-sm btn-outline theme-primary border-0"
            @click="updateMission(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
          <button
            aria-label="Supprimer"
            :disabled="isSubmitting"
            type="button"
            class="btn-sm btn-outline theme-danger border-0"
            @click="deleteMission(rowData)"
          >
            <font-awesome-icon :icon="['far', 'trash-alt']" />
          </button>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
