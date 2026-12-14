<script setup>
import { computed, ref, watchEffect } from "vue";
import { useMaterielStore } from "../../stores/intervention/Materiel.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useStatistiqueStore } from "../../stores/statistique/Statistique.js";

const materielStore = useMaterielStore();
const exerciceComptableStore = useExerciceComptableStore();
const statistiqueStore = useStatistiqueStore();

materielStore.fetchMateriels();
await exerciceComptableStore.fetchExercicesComptables();

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await statistiqueStore.fetchStatistiqueMateriel(exerciceComptableStore.activeId);
  loading.value = false;
});

const allMateriels = ref(false);
const fields = [
  {
    title: "Matériel",
    key: "designation",
  },
  {
    title: "Quantité utilisé",
    key: "quantite",
  },
  {
    title: "Unité",
    key: "unite_abreviation",
  },
  {
    title: "Heures d'utilisation",
    key: "heures",
  },
];

// Une ligne de statistique porte soit un type de matériel, soit un ancien matériel
const materielsUtilises = computed(() =>
  statistiqueStore.materiels.map((m) => ({
    ...m,
    id: m.materiel_type_id ? `type-${m.materiel_type_id}` : `materiel-${m.materiel_id}`,
    quantite: parseFloat(m.nb),
    heures: m.heures === null ? null : parseFloat(m.heures),
  })),
);
const materielsInutilises = computed(() => {
  const utilises = new Set(statistiqueStore.materiels.map((m) => m.materiel_type_id));
  return materielStore.liste
    .filter((m) => !utilises.has(m.id))
    .map((m) => ({ id: `type-${m.id}`, designation: m.designation, quantite: 0 }));
});
const materiels = computed(() =>
  [...materielsUtilises.value, ...(allMateriels.value ? materielsInutilises.value : [])].sort(
    (a, b) => a.designation.localeCompare(b.designation),
  ),
);
</script>

<template>
  <div class="col-12 col-md-6 col-xl-4">
    <base-card title="Stats matériel pour interventions">
      <template #header>
        <base-checkbox
          v-model="allMateriels"
          switch
          label="Afficher le matériel disponible mais pas référencé durant au moins une intervention"
          class="mb-2"
        />
      </template>
      <template #body-table>
        <base-table
          :loading="loading"
          :fields="fields"
          :data="materiels"
          no-data="Aucun matériel utilisé"
          :selectable="true"
        />
      </template>
    </base-card>
  </div>
</template>
