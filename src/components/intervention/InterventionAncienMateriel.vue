<script setup>
import { computed } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import permissions from "/src/composables/permissions.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useMaterielStore } from "../../stores/intervention/Materiel.js";
import InterventionMaterielActions from "./InterventionMaterielActions.vue";

// Temporaire : matériel pas encore migré vers un type, disparaît avec l'ancien matériel
defineProps({
  loading: { type: Boolean, default: false },
});

const interventionStore = useInterventionStore();
const materielStore = useMaterielStore();

// Liste proposée à l'ajout (ModalInterventionMateriel)
await materielStore.fetchMateriels();

const hasEditPermission = useHasPermission(permissions.INTERVENTION.MODIFICATION);
const { showModal } = useModalStore();

const materiels = computed(() => interventionStore.active.materiels.filter((m) => m.materiel_id));

const fields = [
  { title: "Matériel", key: "designation" },
  { title: "Quantité", key: "quantite" },
  { title: "Unité", key: "unite_abreviation" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <base-card title="Matériel consommable et en prêt (ancienne liste)">
    <template #header>
      <button
        v-if="hasEditPermission"
        type="button"
        class="btn btn-primary"
        @click="showModal('ModalInterventionMateriel')"
      >
        Ajouter du matériel
      </button>
    </template>
    <template #body-table>
      <base-table
        :loading="loading"
        :fields="fields"
        :data="materiels"
        :selectable="true"
        no-data="Aucun matériel de l'ancienne liste"
      >
        <template #actions="{ rowData }">
          <intervention-materiel-actions :materiel="rowData" />
        </template>
      </base-table>
    </template>
  </base-card>
</template>
