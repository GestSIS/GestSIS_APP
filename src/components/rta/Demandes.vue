<script setup>
import { ref } from "vue";
import { useRtaStore } from "../../stores/rta/Rta.js";

const rtaStore = useRtaStore();
const loadError = ref(null);
rtaStore
  .fetchDemandes()
  .catch(
    (err) => (loadError.value = err?.message ?? "Erreur lors de la récupération des données RTA"),
  );

const fields = [
  { key: "soumise", title: "Soumise le", type: "datetime" },
  { key: "statut", title: "Statut", slot: "statut" },
  { key: "en_traitement", title: "En traitement le", type: "datetime" },
  { key: "traitee", title: "Traitée le", type: "datetime" },
];

const statusMapping = {
  0: "En cours d'édition",
  1: "Soumise",
  2: "En traitement",
  3: "Traitée",
};
</script>

<template>
  <div v-if="loadError" class="card-body mb-5">
    <div class="alert theme-danger mb-0" role="alert">
      <div class="flex-grow-1">
        {{ loadError }}
      </div>
    </div>
  </div>
  <base-card title="GestSIS">
    <template #body-table>
      <base-table :fields="fields" :data="rtaStore.demandes">
        <template #statut="{ rowData }">
          {{ statusMapping[rowData.statut] }}
        </template>
      </base-table>
    </template>
  </base-card>
</template>
