<script setup>
import { computed, ref, watchEffect } from "vue";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useEcritureCategorieStore } from "../../stores/comptabilite/EcritureCategorie.js";
import { useStatistiqueStore } from "../../stores/statistique/Statistique.js";

const exerciceComptableStore = useExerciceComptableStore();
const ecritureCategorieStore = useEcritureCategorieStore();
const statistiqueStore = useStatistiqueStore();

ecritureCategorieStore.fetchEcritureCategories();
await exerciceComptableStore.fetchExercicesComptables();

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await statistiqueStore.fetchStatistiqueCategorieComptable(exerciceComptableStore.activeId);
  loading.value = false;
});

const allCategorie = ref(false);
const fields = [
  { title: "Catégorie comptable", key: "designation" },
  {
    title: "Nb écritures",
    key: "nb",
    columnClass: "text-end",
    titleClass: "text-end",
  },
  {
    title: "Total",
    key: "total",
    type: Number,
    columnClass: "text-end",
    titleClass: "text-end",
  },
];

const categories = computed(() =>
  ecritureCategorieStore.liste.slice().sort((a, b) => a.tri - b.tri),
);
const stats = computed(() => statistiqueStore.categoriesComptable);
const filteredData = computed(() => {
  const ids = new Set(stats.value.map((c) => c.ecriture_categorie_id));
  return categories.value
    .filter((e) => allCategorie.value || ids.has(e.id))
    .map((c) => ({
      ...c,
      ...stats.value.find((s) => s.ecriture_categorie_id == c.id),
    }));
});
</script>

<template>
  <div class="col-12 md:col-6 xl:col-4">
    <base-card title="Stats catégories comptables">
      <template #header>
        <div class="form-field align-items-center">
          <div class="switch">
            <input
              role="switch"
              switch
              id="switch-categorie-comptable"
              v-model="allCategorie"
              type="checkbox"
            />
          </div>
          <label for="switch-categorie-comptable">Afficher les catégories sans écriture</label>
        </div>
      </template>
      <template #body-table>
        <base-table
          :loading="loading"
          :fields="fields"
          :data="filteredData"
          no-data="Aucun écriture"
          :selectable="true"
        >
          <template #foot>
            <tr>
              <th>Total :</th>
              <th class="text-end">
                {{ filteredData.reduce((acc, a) => acc + (parseInt(a.nb) ?? 0), 0) }}
              </th>
              <th class="text-end">
                {{
                  filteredData
                    .reduce((acc, a) => acc + (parseFloat(a.total) ?? 0), 0.0)
                    .toLocaleString(undefined, { minimumFractionDigits: 2 })
                }}
              </th>
            </tr>
          </template>
        </base-table>
      </template>
    </base-card>
  </div>
</template>
