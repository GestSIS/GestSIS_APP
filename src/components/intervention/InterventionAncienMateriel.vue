<script setup>
import { computed } from "vue";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import InterventionMaterielActions from "./InterventionMaterielActions.vue";

// Temporaire : matériel pas encore migré vers un type (dont les prestations), disparaît avec
// l'ancien matériel. Plus aucun ajout possible.
const interventionStore = useInterventionStore();

const materiels = computed(() => interventionStore.active.materiels.filter((m) => m.materiel_id));

const fields = [
  { title: "Matériel", key: "designation" },
  { title: "Quantité", key: "quantite" },
  { title: "Unité", key: "unite_abreviation" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <base-card v-if="materiels.length" title="Matériel de l'ancienne liste">
    <template #body-table>
      <base-table :fields="fields" :data="materiels" :selectable="true">
        <template #actions="{ rowData }">
          <intervention-materiel-actions :materiel="rowData" />
        </template>
      </base-table>
    </template>
  </base-card>
</template>
