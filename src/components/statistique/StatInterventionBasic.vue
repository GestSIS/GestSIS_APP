<script setup>
import { computed, ref, watchEffect } from "vue";
import { useInterventionTraitementStore } from "../../stores/intervention/InterventionTraitement.js";
import { useStatFederalStore } from "../../stores/intervention/StatFederal.js";
import { useTypeInterventionStore } from "../../stores/intervention/TypeIntervention.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useStatistiqueStore } from "../../stores/statistique/Statistique.js";

const traitementStore = useInterventionTraitementStore();
const statFederalStore = useStatFederalStore();
const typeInterventionStore = useTypeInterventionStore();
const exerciceComptableStore = useExerciceComptableStore();
const statistiqueStore = useStatistiqueStore();

typeInterventionStore.fetchTypeInterventions();
statFederalStore.fetchStatFederals();
traitementStore.fetchTraitements();
await exerciceComptableStore.fetchExercicesComptables();

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await Promise.all([
    statistiqueStore.fetchStatistiqueTypeIntervention(exerciceComptableStore.activeId),
    statistiqueStore.fetchStatistiqueStatFederal(exerciceComptableStore.activeId),
    statistiqueStore.fetchStatistiqueTraitementIntervention(exerciceComptableStore.activeId),
  ]);
  loading.value = false;
});

const allCategories = ref(false);
const displayKey = ref("statistiquesTypeIntervention");
const grouping = {
  statistiquesTypeIntervention: "Types",
  statistiquesStatFederal: "Statistiques fédérale",
  statistiquesInterventionTraitement: "Traitements",
};

const types = computed(() => typeInterventionStore.liste);
const traitements = computed(() => traitementStore.liste);
const statsFederal = computed(() => statFederalStore.liste);

const statistiquesStatFederal = computed(() => statistiqueStore.statFederal);
const statistiquesTypeIntervention = computed(() => statistiqueStore.typeIntervention);
const statistiquesInterventionTraitement = computed(() => statistiqueStore.interventionTraitement);

const occurences = computed(() => {
  const map = {
    statistiquesStatFederal: statistiquesStatFederal,
    statistiquesTypeIntervention: statistiquesTypeIntervention,
    statistiquesInterventionTraitement: statistiquesInterventionTraitement,
  };
  return map[displayKey.value].value.reduce((acc, e) => {
    acc[e.id] = e;
    return acc;
  }, {});
});
const groupingLabel = computed(() => grouping[displayKey.value]);
const groupingData = computed(() => {
  const mapping = {
    statistiquesTypeIntervention: types.value,
    statistiquesStatFederal: statsFederal.value,
    statistiquesInterventionTraitement: traitements.value,
  };
  return mapping[displayKey.value];
});
const filteredData = computed(() => {
  return groupingData.value
    .filter((e) => allCategories.value || occurences.value[e.id])
    .map((e) => ({
      ...e,
      nb: occurences.value[e.id]?.nb ?? 0,
      heures: occurences.value[e.id]?.heures ?? 0,
    }));
});
const fields = computed(() => {
  return [
    {
      title: grouping[displayKey.value],
      key: "designation",
    },
    {
      title: "Nombre",
      key: "nb",
      titleClass: "text-center",
      columnClass: "text-center",
    },
    {
      title: "Heures",
      key: "heures",
      type: Number,
      titleClass: "text-center",
      columnClass: "text-center",
    },
  ].slice(0, displayKey.value != "statistiquesInterventionTraitement" ? 3 : 2);
});
</script>

<template>
  <div class="col-12 md:col-6 xl:col-4">
    <base-card title="Stats interventions">
      <template #header>
        <div class="form-field mb-3">
          <div class="switch">
            <input role="switch" switch id="switch" v-model="allCategories" type="checkbox" />
          </div>
          <label for="switch">
            Afficher les {{ groupingLabel.toLowerCase() }} sans intervention
          </label>
        </div>
      </template>
      <template #body-table>
        <base-table
          :loading="loading"
          :fields="fields"
          :data="filteredData"
          no-data="Aucune intervention"
          :selectable="true"
        >
          <template #head>
            <tr>
              <th>
                <select
                  id="select-categorie"
                  v-model="displayKey"
                  class="form-control form-control-sm"
                >
                  <option v-for="(label, key) in grouping" :key="key" :value="key">
                    {{ label }}
                  </option>
                </select>
              </th>
              <th class="text-center">Nombre</th>
              <th v-if="displayKey != 'statistiquesInterventionTraitement'" class="text-center">
                Heures
              </th>
            </tr>
          </template>
          <template #foot>
            <tr>
              <th>Total :</th>
              <th class="text-center">
                {{
                  Object.values(occurences).reduce(
                    (partialSum, a) => partialSum + (parseInt(a?.nb) ?? 0),
                    0,
                  )
                }}
              </th>
              <th v-if="displayKey != 'statistiquesInterventionTraitement'" class="text-center">
                {{
                  Object.values(occurences)
                    .reduce((partialSum, a) => partialSum + Number.parseFloat(a?.heures ?? 0), 0.0)
                    ?.toLocaleString(undefined, { minimumFractionDigits: 2 })
                }}
              </th>
            </tr>
          </template>
        </base-table>
        <!-- <h4>TODO:</h4>
          <ul>
            <li>Graphique d'un simple tableau</li>
            <li>Répartition des interventions durant l'année -> graph</li>
          </ul> -->
      </template>
    </base-card>
  </div>
</template>
