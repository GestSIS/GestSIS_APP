<script setup>
import { computed, ref, watchEffect } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useTypeInterventionStore } from "../../stores/intervention/TypeIntervention.js";
import { useStatFederalStore } from "../../stores/intervention/StatFederal.js";
import { useInterventionTraitementStore } from "../../stores/intervention/InterventionTraitement.js";
import { useModalStore } from "../../stores/common/Modal.js";
import GenericDetailsRow from "../table/GenericDetailsRow.vue";
import ImputationService from "/src/services/ImputationService.js";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useImputationStore } from "../../stores/comptabilite/Imputation.js";
import { INTERVENTION_STATUT, interventionStatut } from "../../tools/intervention.js";
import { useSubmit } from "../../composables/useSubmit.js";

const sapeurStore = useSapeurStore();
const uniteStore = useUniteStore();
const localiteStore = useLocaliteStore();
const interventionStore = useInterventionStore();
const typeInterventionStore = useTypeInterventionStore();
const statFederalStore = useStatFederalStore();
const interventionTraitementStore = useInterventionTraitementStore();
const exerciceComptableStore = useExerciceComptableStore();
const imputationStore = useImputationStore();
await exerciceComptableStore.fetchExercicesComptables();

typeInterventionStore.fetchTypeInterventions();
sapeurStore.fetchSapeurs();
localiteStore.fetchLocalites();
statFederalStore.fetchStatFederals();
interventionTraitementStore.fetchTraitements();
imputationStore.fetchFraisIndemnitesTypes();

const loading = ref(false);
const init = async () => {
  loading.value = true;
  await interventionStore.fetchInterventions(exerciceComptableStore.activeId);
  loading.value = false;
};
watchEffect(init);

const sapeurs = computed(() => sapeurStore.liste);
const interventions = computed(() =>
  interventionStore.liste
    .filter((e) => e.statut > INTERVENTION_STATUT.A_VALIDER)
    .sort((a, b) => a.date_debut.localeCompare(b.date_debut)),
);
const typesIntervention = computed(() => typeInterventionStore.liste);
const statsFederal = computed(() => statFederalStore.liste);
const traitements = computed(() => interventionTraitementStore.liste);
const localites = computed(() => localiteStore.liste);
const unites = computed(() => uniteStore.liste);
const hasEditPermission = useHasPermission(permissions.COMPTABILITE.MODIFICATION);
const computedData = computed(() => {
  return interventions.value.map((i) => ({
    ...i,
    type_intervention: typesIntervention.value.find((t) => t.id == i.type_intervention_id)
      ?.designation,
    localite: localites.value.find((l) => l.id == i.localite_id)?.designation,
    getData: () => ImputationService.getEcrituresForInterventions(i.id),
  }));
});
const filteredTypesIntervention = computed(() => {
  const ids = new Set(interventions.value.map((i) => i.type_intervention_id));
  return typesIntervention.value.filter((t) => ids.has(t.id));
});
const filteredLocalites = computed(() => {
  const ids = new Set(interventions.value.map((i) => i.localite_id));
  return localites.value.filter((t) => ids.has(t.id));
});
const filteredStatFederal = computed(() => {
  const ids = new Set(interventions.value.map((i) => i.stat_federal_id));
  return statsFederal.value.filter((t) => ids.has(t.id));
});

const selectedId = ref(null);
const selected = (row) => (selectedId.value = row?.id ?? null);
const selectedItem = computed(() => interventions.value.find((i) => i.id == selectedId.value));

const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const imputer = (interventionId) =>
  showModal({
    component: "ModalImputerIntervention",
    data: { id: interventionId },
    callback: init,
    size: 2,
  });

const annulerImputer = async (interventionId) => {
  if (
    !(await confirm(
      "Voulez-vous vraiment supprimer cette imputation ?",
      "Attention, la suppression d'une imputation est irréversible ! Il vous sera cependant possible de réimputer à nouveau cette intervention.",
    ))
  ) {
    return;
  }
  const { ok } = await submit(
    () => imputationStore.annulerImputationIntervention(interventionId),
    "Erreur impossible d'annuler l'imputation",
    "Imputation annulée.",
  );
  if (ok) {
    init();
  }
};
const onRowClass = (dataItem, isSelected) => {
  if (isSelected) {
    return;
  }

  const statutsClass = {
    [INTERVENTION_STATUT.A_SAISIR]: "", //'A saisir',
    [INTERVENTION_STATUT.A_VALIDER]: "", //'A valider',
    [INTERVENTION_STATUT.VALIDEE]: "table-warning", //'Validée',
    [INTERVENTION_STATUT.IMPUTEE]: "table-success", //'Imputée'
  };
  return statutsClass[dataItem.statut];
};

const degres = [
  { id: 1, designation: "Fausse alarme" },
  { id: 2, designation: "Petite" },
  { id: 3, designation: "Moyenne" },
  { id: 4, designation: "Grande" },
];
const detailRowOptions = {
  fields: [
    {
      title: "Sapeur",
      key: "sapeur_id",
      formatter: (field) => sapeurs.value.find((s) => s.id == field)?.nom_prenom,
    },
    // Nature du travail d'une fiche liée (vide pour les présences)
    { title: "Complément", key: "complement" },
    {
      title: "Tarif",
      key: "tarif",
      type: Number,
      titleClass: "text-center",
      columnClass: "text-end",
    },
    {
      title: "Tarif min",
      key: "tarif_min",
      type: Number,
      titleClass: "text-center",
      columnClass: "text-end",
    },
    {
      title: "Pour",
      key: "tarif_min_pour",
      titleClass: "text-center",
      columnClass: "text-end",
    },
    {
      title: "Pro-rata",
      key: "tarif_min_pro_rata",
      type: Boolean,
      titleClass: "text-center",
      columnClass: "text-center",
    },
    {
      title: "Unité",
      key: "type_unite_id",
      titleClass: "text-center",
      columnClass: "text-end",
      formatter: (id) => unites.value.find((u) => u.id == id)?.abreviation,
    },
    {
      title: "Taux",
      key: "taux",
      type: Number,
      titleClass: "text-center",
      columnClass: "text-end",
    },
    {
      title: "Taux description",
      key: "taux_description",
      titleClass: "text-center",
      columnClass: "text-end",
    },
    {
      title: "Quantité",
      key: "quantite",
      type: Number,
      titleClass: "text-center",
      columnClass: "text-end",
    },
    {
      title: "Total",
      key: "total",
      type: Number,
      titleClass: "text-center",
      columnClass: "text-end",
    },
  ],
};
const fields = [
  {
    title: "Date",
    key: "date_debut",
    type: Date,
  },
  {
    title: "Heure",
    key: "heure_debut",
    formatter(value) {
      return value.slice(0, 5);
    },
  },
  {
    title: "Type d'intervention",
    key: "type_intervention",
  },
  {
    title: "Localité",
    key: "localite_id",
    formatter(value) {
      return localites.value.find((l) => l.id == value)?.designation;
    },
  },
  {
    title: "Lieu",
    key: "lieu",
  },
  {
    title: "Stat fédérale",
    key: "stat_federal_id",
    formatter(value) {
      return statsFederal.value.find((s) => s.id == value)?.designation;
    },
  },
  {
    title: "Traitement",
    key: "intervention_traitement_id",
    formatter(value) {
      return traitements.value.find((t) => t.id == value)?.designation;
    },
  },
  {
    title: "Étendue",
    key: "degre",
    formatter(value) {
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
    title: "Actions",
    slot: "actions",
    titleClass: "align-middle text-center",
    columnClass: "align-middle text-center",
  },
];
</script>

<template>
  <stateful-filter
    id="interventions"
    v-slot="{ setFilter, filters, filteredData, canReset, reset }"
    :data="computedData"
  >
    <div class="row">
      <div v-if="hasEditPermission" class="col-12 col-md-4 col-xl-3">
        <base-card title="Actions" body-class="d-grid gap-1">
          <template #body>
            <button
              v-if="!selectedItem || selectedItem?.statut == INTERVENTION_STATUT.VALIDEE"
              class="btn btn-outline-primary"
              :disabled="!selectedItem"
              @click="imputer(selectedItem.id)"
            >
              Imputer
            </button>
            <button
              :disabled="isSubmitting"
              v-if="selectedItem?.statut == INTERVENTION_STATUT.IMPUTEE"
              class="btn btn-outline-danger"
              @click="annulerImputer(selectedItem.id)"
            >
              Annuler l'imputation
            </button>
          </template>
        </base-card>
      </div>
      <div class="col-12 col-md-8 col-xl-9">
        <search aria-label="Filtres">
          <base-card title="Filtres">
            <template #body>
              <div class="row">
                <div class="col-md-4">
                  <base-select
                    class="mb-1"
                    base-option="&lt;Localité&gt;"
                    aria-label="Localité"
                    :options="filteredLocalites"
                    :model-value="filters.localite_id"
                    @update:model-value="(value) => setFilter('localite_id', value)"
                  />
                </div>
                <div class="col-md-4">
                  <base-select
                    class="mb-1"
                    base-option="&lt;Type&gt;"
                    aria-label="Type"
                    :options="filteredTypesIntervention"
                    :model-value="filters.type_intervention_id"
                    @update:model-value="(value) => setFilter('type_intervention_id', value)"
                  />
                </div>
                <div class="col-md-4">
                  <base-select
                    class="mb-1"
                    base-option="&lt;Statistique fédérale&gt;"
                    aria-label="Statistique fédérale"
                    :options="filteredStatFederal"
                    :model-value="filters.stat_federal_id"
                    @update:model-value="(value) => setFilter('stat_federal_id', value)"
                  />
                </div>
                <div class="col-md-4">
                  <base-select
                    class="mb-1"
                    base-option="&lt;Traitement&gt;"
                    aria-label="Traitement"
                    :options="traitements"
                    :model-value="filters.intervention_traitement_id"
                    @update:model-value="(value) => setFilter('intervention_traitement_id', value)"
                  />
                </div>
                <div class="col-md-4">
                  <base-select
                    class="mb-1"
                    base-option="&lt;Etendue&gt;"
                    aria-label="Etendue"
                    :options="degres"
                    :model-value="filters.degre"
                    @update:model-value="(value) => setFilter('degre', value)"
                  />
                </div>
                <div v-if="canReset" class="col-md-4 mb-1">
                  <button type="button" class="btn btn-sm btn-warning w-100" @click="reset">
                    Réinitialiser
                  </button>
                </div>
              </div>
            </template>
          </base-card>
        </search>
      </div>
      <div class="col-sm-12 col-xl-12">
        <base-card title="Interventions">
          <template #header>
            <!--<button @click.prevent="save" class="btn btn-primary">-->
            <!--  Enregistrer-->
            <!--</button>-->
          </template>
          <template #body-table>
            <base-table
              :loading="loading"
              :fields="fields"
              :row-class="onRowClass"
              no-data="Aucune écriture à afficher"
              :detail-row-column="true"
              :detail-row-column-hide-button="(r) => r.statut !== INTERVENTION_STATUT.IMPUTEE"
              :data="filteredData"
              :selectable="true"
              @selected="selected"
            >
              <template #detail-row="{ rowData }">
                <generic-details-row :options="detailRowOptions" :row-data="rowData" />
              </template>
              <template #statut="{ value }">
                <status-badge :status="interventionStatut(value)" />
              </template>
              <template #actions="{ rowData }">
                <button
                  v-if="hasEditPermission && rowData.statut === INTERVENTION_STATUT.VALIDEE"
                  class="btn btn-outline-primary border-0"
                  title="Imputer"
                  @click="imputer(rowData.id)"
                >
                  <font-awesome-icon :icon="['fas', 'file-invoice-dollar']" />
                </button>
                <button
                  :disabled="isSubmitting"
                  v-if="hasEditPermission && rowData.statut === INTERVENTION_STATUT.IMPUTEE"
                  class="btn btn-outline-primary border-0"
                  title="Annuler imputation"
                  @click="annulerImputer(rowData.id)"
                >
                  <font-awesome-icon :icon="['fas', 'ban']" />
                </button>
              </template>
            </base-table>
          </template>
        </base-card>
      </div>
    </div>
  </stateful-filter>
</template>
