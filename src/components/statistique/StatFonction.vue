<script setup>
import { computed, ref, watchEffect } from "vue";
import { useFonctionStore } from "../../stores/sapeur/Fonction.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useStatistiqueStore } from "../../stores/statistique/Statistique.js";

const fonctionStore = useFonctionStore();
const exerciceComptableStore = useExerciceComptableStore();
const statistiqueStore = useStatistiqueStore();

fonctionStore.fetchFonctions();
await exerciceComptableStore.fetchExercicesComptables();

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await statistiqueStore.fetchStatistiqueFonction(exerciceComptableStore.activeId);
  loading.value = false;
});

const allFonctions = ref(false);
const fields = [
  { title: "Fonction", key: "nom" },
  { title: "Nombre", key: "quantite" },
];

const fonctions = computed(() => fonctionStore.liste);
const sapeurFonctions = computed(() => statistiqueStore.fonctions);
const occurences = computed(() => {
  return sapeurFonctions.value.reduce(
    (prev, { fonction_id, nb }) => (
      (prev[fonction_id] = (prev[fonction_id] ?? 0) + parseFloat(nb)),
      prev
    ),
    {},
  );
});
const filteredFonction = computed(() => {
  return fonctions.value
    .filter((e) => allFonctions.value || occurences.value[e.id])
    .map((e) => ({ ...e, quantite: occurences.value[e.id] ?? 0 }));
});
</script>

<template>
  <div class="col-12 md:col-6 xl:col-4">
    <base-card title="Stats fonctions">
      <template #header>
        <div class="form-field mb-3">
          <div class="switch">
            <input
              role="switch"
              switch
              id="switch-fonction"
              v-model="allFonctions"
              type="checkbox"
            />
          </div>
          <label for="switch-fonction">Afficher toutes les fonctions</label>
        </div>
      </template>
      <template #body-table>
        <base-table
          :loading="loading"
          :fields="fields"
          :data="filteredFonction"
          no-data="Aucune fonction"
          :selectable="true"
        />
      </template>
    </base-card>
  </div>
</template>
