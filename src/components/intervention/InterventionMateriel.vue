<script setup>
import { computed } from "vue";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import InterventionMaterielActions from "./InterventionMaterielActions.vue";

// Matériel rattaché à un type de matériel
defineProps({
  loading: { type: Boolean, default: false },
});

const interventionStore = useInterventionStore();

const materiels = computed(() =>
  interventionStore.active.materiels.filter((m) => m.materiel_type_id),
);

// Colonne affichée seulement si un matériel de l'intervention a des heures
const showHours = computed(() =>
  materiels.value.some((m) => m.a_heures_utilisation || m.heures_utilisation != null),
);
const fields = computed(() => [
  { title: "Matériel", key: "designation" },
  { title: "Quantité", key: "quantite" },
  ...(showHours.value ? [{ title: "Heures d'utilisation", key: "heures_utilisation" }] : []),
  { title: "Actions", slot: "actions" },
]);
</script>

<template>
  <base-card title="Matériel consommable et en prêt">
    <template #body-table>
      <base-table
        :loading="loading"
        :fields="fields"
        :data="materiels"
        :selectable="true"
        no-data="Aucun matériel consommable ou en prêt"
      >
        <template #actions="{ rowData }">
          <intervention-materiel-actions :materiel="rowData" />
        </template>
      </base-table>
    </template>
  </base-card>
</template>
