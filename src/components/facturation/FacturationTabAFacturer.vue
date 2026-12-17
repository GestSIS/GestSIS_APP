<script setup>
import { ref, watchEffect } from "vue";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { interventionStatut } from "../../tools/intervention.js";

const exerciceComptableStore = useExerciceComptableStore();
const interventionStore = useInterventionStore();
const hasInterventionPermission = useHasPermission(permissions.INTERVENTION.LECTURE);

await exerciceComptableStore.fetchExercicesComptables();

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await interventionStore.fetchInterventionsAFacturer(exerciceComptableStore.activeId);
  loading.value = false;
});

const fields = [
  { title: "Date", key: "date_debut", type: Date },
  { title: "Intervention", key: "objet" },
  { title: "Lieu", key: "lieu" },
  {
    title: "Statut",
    key: "statut",
    slot: "statut",
    formatter: (statut) => interventionStatut(statut).label,
  },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <base-card>
    <template #body-table>
      <base-table
        :data="interventionStore.aFacturer"
        :loading="loading"
        :fields="fields"
        show-count
        no-data="Aucune intervention à facturer"
      >
        <template #statut="{ rowData }">
          <status-badge :status="interventionStatut(rowData.statut)" />
        </template>
        <template #actions="{ rowData }">
          <router-link
            v-if="hasInterventionPermission"
            :to="{ name: 'intervention-facturation', params: { id: rowData.id } }"
            class="btn btn-sm btn-outline-primary"
          >
            Préparer la facture
          </router-link>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
