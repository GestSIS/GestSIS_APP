<script setup>
import { useModalStore } from "../stores/common/Modal";
import permissions from "../composables/permissions.js";
import ExerciceComptable from "/src/components/exercice_comptable/ExerciceComptable.vue";
import { computed, ref, watch, watchEffect } from "vue";
import { useHasPermission } from "../composables/useHasPermission.js";
import { useValidationIntervention } from "../composables/useValidationIntervention.js";
import { useSapeurStore } from "../stores/sapeur/Sapeur.js";
import { useLocaliteStore } from "../stores/common/Localite.js";
import { useExerciceComptableStore } from "../stores/comptabilite/ExerciceComptable.js";
import { useInterventionStore } from "../stores/intervention/Intervention.js";
import { useInterventionTraitementStore } from "../stores/intervention/InterventionTraitement.js";
import { useStatFederalStore } from "../stores/intervention/StatFederal.js";
import { useTypeInterventionStore } from "../stores/intervention/TypeIntervention.js";
import {
  INTERVENTION_STATUT,
  interventionStatut,
  interventionFacturationStatut,
} from "../tools/intervention.js";
import { useSubmit } from "../composables/useSubmit.js";

const sapeurStore = useSapeurStore();
const localiteStore = useLocaliteStore();
const exerciceComptableStore = useExerciceComptableStore();
const interventionStore = useInterventionStore();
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
  await interventionStore.fetchInterventions(exerciceComptableStore.activeId);
  loading.value = false;
});

await Promise.all([
  loadSapeurs,
  loadLocalities,
  loadStatFederal,
  loadTypeInterventions,
  loadInterventionTraitement,
]);

const selectedId = ref(null);

const interventions = computed(() =>
  interventionStore.liste.slice().sort((a, b) => b.date_debut.localeCompare(a.date_debut)),
);
const types = computed(() => typeInterventionStore.liste);
const stats = computed(() => statFederalStore.liste);
const traitements = computed(() => traitementStore.liste);
const localites = computed(() => localiteStore.liste);
const hasValidationPermission = useHasPermission(permissions.INTERVENTION.VALIDATION);
const hasEditPermission = useHasPermission(permissions.INTERVENTION.MODIFICATION);

const computedData = computed(() => {
  return interventions.value.map((e) => ({
    ...e,
    type_intervention: types.value.find((c) => c.id == e.type_intervention_id)?.designation,
    localite: localites.value.find((l) => l.id == e.localite_id)?.designation,
    stat_federal: stats.value.find((l) => l.id == e.stat_federal_id)?.designation,
    traitement: traitements.value.find((l) => l.id == e.intervention_traitement_id)?.designation,
  }));
});
const filteredInterventionsTypes = computed(() => {
  const ids = new Set(interventions.value.map((i) => parseInt(i.type_intervention_id)));
  return types.value.filter((t) => ids.has(t.id));
});
const filteredLocalites = computed(() => {
  const ids = new Set(interventions.value.map((i) => parseInt(i.localite_id)));
  return localites.value.filter((t) => ids.has(t.id));
});
const filteredStatFederal = computed(() => {
  const ids = new Set(interventions.value.map((i) => parseInt(i.stat_federal_id)));
  return stats.value.filter((t) => ids.has(t.id));
});
const canDelete = computed(() => {
  return (
    selectedId.value &&
    interventions.value.filter(
      (i) => i.id == selectedId.value && i.statut < INTERVENTION_STATUT.IMPUTEE,
    ).length > 0
  );
});

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const select = (row) => (selectedId.value = row?.id);

const supprimerIntervention = async (id) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer l'intervention ?",
      "Attention, la suppression d'une intervention est irréversible ! Toutes les données relatives à celle-ci seront supprimées définitivement.",
    )
  ) {
    await submit(
      () => interventionStore.removeIntervention(id),
      "Erreur lors de la suppression de l'intervention.",
      "Intervention supprimée.",
    );
  }
};
const validerIntervention = async (id) => {
  await submit(
    () => interventionStore.validerIntervention(id),
    "Erreur lors de la validation de l'intervention.",
    "Intervention validée.",
  );
};
const { devaliderInterventionId } = useValidationIntervention();

const rapportIntervention = () => {
  const intervention = interventions.value.find((i) => i.id == selectedId.value);
  showModal({
    component: "ModalRapportIntervention",
    size: 1,
    data: {
      interventionId: selectedId.value,
      statut: intervention.statut,
      date: intervention.date_debut,
    },
  });
};
const onRowClass = (dataItem, isSelected) => {
  if (isSelected) {
    return;
  }
  const statutsClass = {
    0: "", // 'A saisir',
    1: "", // 'En attente de validation',
    2: "table-info", // 'Validée',
    3: "table-success", //'Imputée'
  };
  return statutsClass[dataItem.statut];
};

const fields = [
  { title: "Date", key: "date_debut", type: Date },
  { title: "Heure", key: "heure_debut", type: "time" },
  { title: "Type d'intervention", key: "type_intervention" },
  { title: "Localité", key: "localite" },
  { title: "Lieu", key: "lieu", columnClass: "align-middle" },
  { title: "Stat fédérale", key: "stat_federal" },
  { title: "Traitement", key: "traitement" },
  {
    title: "Étendue",
    key: "degre",
    formatter: (value) => {
      const degre = {
        1: "Fausse-alarme",
        2: "Petite",
        3: "Moyenne",
        4: "Grande",
      };
      return degre[value];
    },
  },
  {
    title: "Statut",
    key: "statut",
    slot: "statut",
    titleClass: "text-center",
    columnClass: "text-center",
  },
  {
    title: "Facturation",
    key: "statut_facturation",
    slot: "facturation",
    titleClass: "text-center",
    columnClass: "text-center",
  },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <stateful-filter
    id="interventions"
    v-slot="{ setFilter, filters, filteredData, canReset, reset }"
    :data="computedData"
  >
    <div class="container-fluid">
      <div class="row">
        <div class="col-sm-6">
          <nav aria-label="breadcrumb">
            <ol class="breadcrumb m-3">
              <li class="breadcrumb-item">
                <router-link :to="{ name: 'accueil' }">Accueil</router-link>
              </li>
              <li class="breadcrumb-item active" aria-current="page">Interventions</li>
            </ol>
          </nav>
        </div>
        <div class="col-sm-6 d-flex justify-content-end">
          <exercice-comptable />
        </div>
      </div>
      <div class="row">
        <div class="col-md-3">
          <base-card title="Actions" body-class="d-grid gap-1">
            <template #body>
              <router-link
                v-slot="{ navigate }"
                custom
                :to="{ name: 'intervention-details', params: { id: 'new' } }"
              >
                <button v-if="hasEditPermission" class="btn btn-outline-primary" @click="navigate">
                  Ajouter une intervention
                </button>
              </router-link>
              <router-link v-slot="{ navigate }" custom :to="'/interventions/' + selectedId">
                <button :disabled="!selectedId" class="btn btn-outline-primary" @click="navigate">
                  {{ hasEditPermission ? "Modifier" : "Aperçu" }}
                </button>
              </router-link>
              <button
                v-if="hasEditPermission"
                :disabled="!canDelete || isSubmitting"
                class="btn btn-outline-danger"
                @click="supprimerIntervention(selectedId)"
              >
                Supprimer
              </button>
            </template>
          </base-card>
        </div>
        <div class="col-md-3">
          <base-card title="Impressions" body-class="d-grid gap-1">
            <template #body>
              <button
                :disabled="!selectedId"
                class="btn btn-outline-primary"
                @click="rapportIntervention"
              >
                Rapport d'intervention
              </button>
            </template>
          </base-card>
        </div>
        <div class="col-md-6">
          <search aria-label="Filtres">
            <base-card title="Filtres">
              <template #body>
                <div class="row">
                  <div class="col-md-4">
                    <base-select
                      class="mb-1"
                      :options="filteredLocalites"
                      base-option="<Localité>"
                      aria-label="Localité"
                      :model-value="filters.localite_id"
                      @update:model-value="(value) => setFilter('localite_id', value)"
                    />
                  </div>
                  <div class="col-md-4">
                    <base-select
                      class="mb-1"
                      :options="filteredInterventionsTypes"
                      base-option="<Type>"
                      aria-label="Type"
                      :model-value="filters.type_intervention_id"
                      @update:model-value="(value) => setFilter('type_intervention_id', value)"
                    />
                  </div>
                  <div class="col-md-4">
                    <base-select
                      class="mb-1"
                      :options="filteredStatFederal"
                      base-option="<Statistique fédérale>"
                      aria-label="Statistique fédérale"
                      :model-value="filters.stat_federal_id"
                      @update:model-value="(value) => setFilter('stat_federal_id', value)"
                    />
                  </div>
                  <div class="col-md-4">
                    <base-select
                      class="mb-1"
                      :options="traitements"
                      base-option="<Traitement>"
                      aria-label="Traitement"
                      :model-value="filters.intervention_traitement_id"
                      @update:model-value="
                        (value) => setFilter('intervention_traitement_id', value)
                      "
                    />
                  </div>
                  <div class="col-md-4">
                    <base-select
                      class="mb-1"
                      base-option="<Etendue>"
                      aria-label="Etendue"
                      :options="[
                        { id: 1, designation: 'Fausse alarme' },
                        { id: 2, designation: 'Petite' },
                        { id: 3, designation: 'Moyenne' },
                        { id: 4, designation: 'Grande' },
                      ]"
                      :model-value="filters.degre"
                      @update:model-value="(value) => setFilter('degre', value)"
                    />
                  </div>
                  <div v-if="canReset" class="col-md-4">
                    <button class="btn btn-sm btn-warning w-100" @click="reset">
                      Réinitialiser
                    </button>
                  </div>
                </div>
              </template>
            </base-card>
          </search>
        </div>
      </div>
      <div class="row">
        <div class="col-md-12">
          <base-card>
            <template #body-table>
              <base-table
                :loading="loading"
                :fields="fields"
                :row-class="onRowClass"
                no-data="Aucune intervention à afficher"
                :data="filteredData ?? []"
                show-count
                :selectable="true"
                @selected="select"
              >
                <template #statut="{ value }">
                  <status-badge :status="interventionStatut(value)" />
                </template>
                <template #facturation="{ value }">
                  <status-badge :status="interventionFacturationStatut(value)" />
                </template>
                <template #actions="{ rowData }">
                  <router-link
                    aria-label="Modifier"
                    v-slot="{ navigate }"
                    :to="'/interventions/' + rowData.id"
                    custom
                  >
                    <button
                      aria-label="Modifier"
                      class="btn btn-outline-primary border-0"
                      @click="navigate"
                    >
                      <font-awesome-icon :icon="['far', 'edit']" />
                    </button>
                  </router-link>
                  <button
                    v-if="
                      hasValidationPermission && rowData.statut === INTERVENTION_STATUT.A_VALIDER
                    "
                    :disabled="isSubmitting"
                    title="Valider"
                    class="btn btn-outline-success border-0"
                    @click="validerIntervention(rowData.id)"
                  >
                    <font-awesome-icon :icon="['fas', 'check']" />
                  </button>
                  <button
                    v-if="hasValidationPermission && rowData.statut === INTERVENTION_STATUT.VALIDEE"
                    title="Annuler la validation"
                    class="btn btn-outline-warning border-0"
                    @click="devaliderInterventionId(rowData.id)"
                  >
                    <font-awesome-icon :icon="['fas', 'rotate-left']" />
                  </button>
                  <button
                    :disabled="isSubmitting"
                    v-if="hasEditPermission && rowData.statut < INTERVENTION_STATUT.IMPUTEE"
                    title="supprimer"
                    class="btn btn-outline-danger border-0"
                    @click="supprimerIntervention(rowData.id)"
                  >
                    <font-awesome-icon :icon="['far', 'trash-alt']" />
                  </button>
                </template>
              </base-table>
            </template>
          </base-card>
        </div>
      </div>
    </div>
  </stateful-filter>
</template>
