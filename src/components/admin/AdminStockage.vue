<script setup>
import { computed, ref } from "vue";
import { useAdminStore } from "../../stores/admin/Admin";
import { formatBytes } from "../../tools/formatters.js";

const adminStore = useAdminStore();

const loading = ref(true);

Promise.all([adminStore.loadAllOrganisations(), adminStore.loadAllSisStockage()])
  .then(() => (loading.value = false))
  .catch(() => (loading.value = false));

const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);

const computedData = computed(() =>
  Object.entries(adminStore.stockage)
    .map(([sisKey, usage]) => ({
      id: sisKey,
      nom: adminStore.organisations.find((o) => o.org_key === sisKey)?.nom,
      ...Object.fromEntries(
        Object.entries(usage).map(([category, { bytes }]) => [category, bytes]),
      ),
      files: sum(Object.values(usage), "files"),
      total: sum(Object.values(usage), "bytes"),
    }))
    .sort((a, b) => b.total - a.total),
);

const numeric = { titleClass: "text-end", columnClass: "text-end" };
const sumFields = [
  { title: "Photos", key: "photos", formatter: formatBytes, ...numeric },
  { title: "Contrôles médicaux", key: "controles_medicaux", formatter: formatBytes, ...numeric },
  { title: "Excuses", key: "excuses", formatter: formatBytes, ...numeric },
  { title: "Logo", key: "logo", formatter: formatBytes, ...numeric },
  { title: "Autres", key: "autres", formatter: formatBytes, ...numeric },
  { title: "Fichiers", key: "files", formatter: (count) => count, ...numeric },
  { title: "Total", key: "total", formatter: formatBytes, ...numeric },
];
const fields = [{ title: "org_key", key: "id" }, { title: "Nom", key: "nom" }, ...sumFields];
</script>

<template>
  <base-card title="Stockage">
    <template #body-table>
      <base-table
        :fields="fields"
        :data="computedData"
        :loading="loading"
        :hide-download="true"
        no-data="Aucune donnée de stockage"
      >
        <template #foot="{ data }">
          <tr v-if="data.length">
            <th colspan="2">Total</th>
            <th v-for="f in sumFields" :key="f.key" :class="f.columnClass">
              {{ f.formatter(sum(data, f.key)) }}
            </th>
          </tr>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
