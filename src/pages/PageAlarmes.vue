<script setup>
import { useModalStore } from "../stores/common/Modal";
import permissions from "../composables/permissions.js";
import ExerciceComptable from "/src/components/exercice_comptable/ExerciceComptable.vue";
import { computed, ref, watch, watchEffect } from "vue";
import { useHasPermission } from "../composables/useHasPermission.js";
import { useSapeurStore } from "../stores/sapeur/Sapeur.js";
import { useLocaliteStore } from "../stores/common/Localite.js";
import { useExerciceComptableStore } from "../stores/comptabilite/ExerciceComptable.js";
import { useInterventionStore } from "../stores/intervention/Intervention.js";
import { useInterventionTraitementStore } from "../stores/intervention/InterventionTraitement.js";
import { useStatFederalStore } from "../stores/intervention/StatFederal.js";
import { useTypeInterventionStore } from "../stores/intervention/TypeIntervention.js";
import { useAlarmeStore } from "../stores/alarme/Alarme";

const sapeurStore = useSapeurStore();
const localiteStore = useLocaliteStore();
const exerciceComptableStore = useExerciceComptableStore();
const alarmeStore = useAlarmeStore();
const traitementStore = useInterventionTraitementStore();
const statFederalStore = useStatFederalStore();
const typeInterventionStore = useTypeInterventionStore();

const loadSapeurs = sapeurStore.fetchSapeurs();
const loadLocalities = localiteStore.fetchLocalites();
const loadStatFederal = statFederalStore.fetchStatFederals();
const loadTypeInterventions = typeInterventionStore.fetchTypeInterventions();
const loadInterventionTraitement = traitementStore.fetchTraitements();

await exerciceComptableStore.fetchExercicesComptables();

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await alarmeStore.fetchAlarmes();
  loading.value = false;
});

await Promise.all([
  loadSapeurs,
  loadLocalities,
  loadStatFederal,
  loadTypeInterventions,
  loadInterventionTraitement,
]);

const alarmes = computed(
  () => alarmeStore.liste, //.sort((a, b) => b.date_debut.localeCompare(a.date_debut)),
);

const computedData = computed(() => {
  return alarmes.value.map((a) => ({
    ...a,
    groupes: [...new Set(a.firefighters.map((s) => s.group_number))],
  }));
});

const fields = [
  { title: "id", key: "id" },
  { title: "address", key: "address" },
  { title: "complement", key: "complement" },
  { title: "location_wgs84", key: "location_wgs84" },
  { title: "location_lv95", key: "location_lv95" },
  { title: "type", key: "type" },
  { title: "sis", key: "sis", slot: "sis" },
  { title: "firefighters", key: "firefighters", slot: "firefighters" },
  { title: "groupes", key: "groupes", slot: "groupes" },
  { title: "description", key: "description" },
  { title: "couleur", key: "couleur" },
  { title: "code", key: "code" },
  { title: "date_creation", key: "date_creation", type: "datetime" },
  { title: "debut_alarme", key: "debut_alarme", type: "datetime" },
  { title: "fin_alarme", key: "fin_alarme", type: "datetime" },
  { title: "has_been_read", key: "has_been_read", type: Boolean },
  { title: "unresolved", key: "unresolved" },
];
</script>

<template>
  <stateful-filter id="interventions" v-slot="{ filteredData }" :data="computedData">
    <div class="container-fluid">
      <div class="row">
        <div class="sm:col-6">
          <nav aria-label="breadcrumb">
            <ol class="breadcrumb m-5">
              <li class="breadcrumb-item">
                <router-link class="breadcrumb-link" :to="{ name: 'accueil' }">Accueil</router-link>
              </li>
              <li class="breadcrumb-divider" aria-hidden="true"></li>
              <li class="breadcrumb-item active" aria-current="page">
                <span class="breadcrumb-link active">Alarmes</span>
              </li>
            </ol>
          </nav>
        </div>
        <div class="sm:col-6 d-flex justify-content-end">
          <exercice-comptable />
        </div>
      </div>
      <div class="row">
        <div class="md:col-12">
          <base-card>
            <template #body-table>
              <base-table
                :loading="loading"
                :fields="fields"
                no-data="Aucune alarme à afficher"
                :data="filteredData ?? []"
                :selectable="true"
                @selected="select"
              >
                <template #firefighters="{ rowData }">
                  <div v-for="sis in rowData.sis" :key="sis">
                    {{ sis }}
                  </div>
                  <div v-for="sapeur in rowData.firefighters" :key="sapeur.id">
                    {{ sapeur.fullname }} {{ sapeur.sis }}
                  </div>
                </template>
                <template #groupes="{ rowData }">
                  <div v-for="groupe in rowData.groupes" :key="groupe">
                    {{ groupe }}
                  </div>
                </template>
              </base-table>
            </template>
          </base-card>
        </div>
      </div>
    </div>
  </stateful-filter>
</template>
