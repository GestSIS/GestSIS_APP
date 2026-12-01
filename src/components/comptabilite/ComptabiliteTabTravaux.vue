<script setup>
import { computed, ref, watchEffect } from "vue";
import { ecritureTypeLabel } from "../../tools/comptabilite.js";
import { TRAVAIL_STATUT, travailStatut, travailStatutOptions } from "../../tools/travail.js";
import { useNotification } from "../../composables/useNotification.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useTravailStore } from "../../stores/travail/Travail.js";
import { useTravailTypeStore } from "../../stores/travail/TravailType.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useEcritureCategorieStore } from "../../stores/comptabilite/EcritureCategorie.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useImputationStore } from "../../stores/comptabilite/Imputation.js";

import GenericDetailsRow from "../table/GenericDetailsRow.vue";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";

const uniteStore = useUniteStore();
const travailStore = useTravailStore();
const travailTypeStore = useTravailTypeStore();
const sapeurStore = useSapeurStore();
const exerciceComptableStore = useExerciceComptableStore();
const compteStore = useCompteStore();
const ecritureCategorieStore = useEcritureCategorieStore();
const imputationStore = useImputationStore();

await exerciceComptableStore.fetchExercicesComptables();

ecritureCategorieStore.fetchEcritureCategories();
uniteStore.fetchUnites();
sapeurStore.fetchSapeurs();
travailTypeStore.fetchTravailTypes();
compteStore.fetchComptes();

const activeExerciceComptableId = computed(() => exerciceComptableStore.activeId);

const loading = ref(false);
watchEffect(async () => {
  loading.value = true;
  await travailStore.fetchTravaux(activeExerciceComptableId.value);
  loading.value = false;
});

const selectedId = ref(null);
const selected = (row) => (selectedId.value = row?.id ?? null);
const selectedItem = computed(() => {
  return travaux.value.find((c) => c.id == selectedId.value);
});

const travaux = computed(() =>
  // Les fiches liées à un exercice ou une intervention s'imputent avec leur événement
  travailStore.liste.filter(
    (t) => t.statut >= TRAVAIL_STATUT.ACCEPTE && !t.exercice_id && !t.intervention_id,
  ),
);
const sapeurs = computed(() => sapeurStore.liste);
const travailTypes = computed(() => travailTypeStore.liste);
const unites = computed(() => uniteStore.liste);
const hasEditPermission = useHasPermission(permissions.COMPTABILITE.MODIFICATION);

const computedData = computed(() => {
  return travaux.value.map((e) => ({
    ...e,
    travail_type: travailTypes.value.find((t) => t.id == e.travail_type_id)?.designation,
    sapeur: sapeurs.value.find((s) => s.id == e.sapeur_id)?.nom_prenom,
    auteur: sapeurs.value.find((s) => s.id == e.auteur_id)?.nom_prenom,
    unite: unites.value.find(
      (u) => u.id == travailTypes.value.find((t) => t.id == e.travail_type_id)?.type_unite_id,
    )?.unite,
    getData: () => Promise.resolve(e.ecritures),
  }));
});
const filteredSapeurs = computed(() => {
  const ids = new Set(travaux.value.map((i) => i.sapeur_id));
  return sapeurs.value.filter((t) => ids.has(t.id));
});
const filteredTravailTypes = computed(() => {
  const ids = new Set(travaux.value.map((i) => i.travail_type_id));
  return travailTypes.value.filter((t) => ids.has(t.id));
});

const notify = useNotification();
const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const imputer = async (travailId) => {
  const ids = travailId
    ? [travailId]
    : travaux.value.filter((t) => t.statut == TRAVAIL_STATUT.ACCEPTE).map((t) => t.id);

  if (!ids.length) {
    notify.warning("Aucun travail à imputer");
    return;
  }

  const { ok } = await submit(
    () => imputationStore.imputerTravail(ids),
    "Erreur lors de l'imputation des travaux",
    "Travaux imputés avec succès",
  );
  if (ok) {
    travailStore.fetchTravaux(activeExerciceComptableId.value);
  }
};
const annulerImputer = async (travailId) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cette imputation ?",
      "Attention, la suppression d'une imputation est irréversible ! Il vous sera cependant possible de réimputer à nouveau ce travail.",
    )
  ) {
    await submit(
      () => imputationStore.annulerImputationTravail(travailId),
      "Erreur impossible d'annuler l'imputation",
      "Imputation annulée.",
    );
  }
};

const onRowClass = (dataItem, isSelected) => {
  if (isSelected) {
    return;
  }

  return dataItem?.statut == TRAVAIL_STATUT.IMPUTE ? "table-success" : "table-warning";
};

const detailRowOptions = {
  fields: [
    {
      title: "Type",
      key: "type",
      formatter: ecritureTypeLabel,
    },
    {
      title: "Tarif",
      key: "tarif",
      titleClass: "text-center",
      columnClass: "text-end",
    },
    {
      title: "Quantite",
      key: "quantite",
      titleClass: "text-center",
      columnClass: "text-end",
    },
    {
      title: "Total",
      key: "total",
      formatter: (total, ecriture) => (ecriture.module == 5 ? -total : total),
      type: Number,
      titleClass: "text-center",
      columnClass: "text-end",
    },
  ],
};
const fields = [
  { title: "Date", key: "date", type: Date },
  { title: "Sapeur", key: "sapeur" },
  { title: "Travail", key: "travail_type" },
  { title: "Désignation", key: "designation" },
  { title: "Quantité", key: "quantite" },
  { title: "Unité", key: "unite" },
  { title: "Auteur", key: "auteur" },
  { title: "Date demande", key: "date_demande", type: Date },
  {
    title: "Statut",
    key: "statut",
    slot: "statut",
    formatter: (value) => travailStatut(value).label,
    titleClass: "text-center",
    columnClass: "text-center",
  },
  { title: "Justification", key: "justification" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <stateful-filter
    id="travaux"
    v-slot="{ setFilter, filters, filteredData, canReset, reset }"
    :data="computedData"
  >
    <div class="row">
      <div v-if="hasEditPermission" class="col-12 col-md-4 col-xl-3">
        <base-card title="Actions" body-class="d-grid gap-1">
          <template #body>
            <button
              v-if="!selectedItem || selectedItem?.statut == TRAVAIL_STATUT.ACCEPTE"
              class="btn btn-outline-primary"
              :disabled="isSubmitting || selectedItem?.statut != TRAVAIL_STATUT.ACCEPTE"
              @click="imputer(selectedId)"
            >
              Imputer le travail
            </button>
            <button
              :disabled="isSubmitting"
              v-if="selectedItem?.statut == TRAVAIL_STATUT.IMPUTE"
              class="btn btn-outline-danger"
              @click="annulerImputer(selectedId)"
            >
              Annuler l'imputation du travail
            </button>
            <button class="btn btn-outline-primary" :disabled="isSubmitting" @click="imputer()">
              Tout imputer
            </button>
            <!-- <button :disabled="isSubmitting"
            v-if="selectedItem?.ecritures?.length"
            class="btn btn-outline-danger"
            @click="annulerImputer()"
          >
            Annuler toutes les imputations
          </button> -->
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
                    display-key="nom_prenom"
                    base-option="&lt;Sapeur&gt;"
                    aria-label="Sapeur"
                    :options="filteredSapeurs"
                    :model-value="filters.sapeur_id"
                    @update:model-value="(value) => setFilter('sapeur_id', value)"
                  />
                </div>
                <div class="col-md-4">
                  <base-select
                    class="mb-1"
                    :options="filteredTravailTypes"
                    base-option="<Type>"
                    aria-label="Type"
                    :model-value="filters.travail_type_id"
                    @update:model-value="(value) => setFilter('travail_type_id', value)"
                  />
                </div>
                <div class="col-md-4">
                  <base-select
                    base-option="<Statut>"
                    aria-label="Statut"
                    :options="travailStatutOptions"
                    :model-value="filters.statut"
                    @update:model-value="(value) => setFilter('statut', value)"
                  />
                </div>
                <div v-if="canReset" class="col-md-4">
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
        <base-card title="Fiches de travails">
          <template #body-table>
            <base-table
              :loading="loading"
              :fields="fields"
              :row-class="onRowClass"
              no-data="Aucun travail à afficher"
              :detail-row-column="true"
              :detail-row-column-hide-button="(r) => r.statut !== TRAVAIL_STATUT.IMPUTE"
              :data="filteredData"
              :selectable="true"
              @selected="selected"
            >
              <template #detail-row="{ rowData }">
                <generic-details-row :options="detailRowOptions" :row-data="rowData" />
              </template>
              <template #statut="{ value }">
                <status-badge :status="travailStatut(value)" />
              </template>
              <template #actions="{ rowData }">
                <button
                  :disabled="isSubmitting"
                  v-if="hasEditPermission && rowData.statut == TRAVAIL_STATUT.IMPUTE"
                  class="btn btn-outline-primary border-0"
                  title="Annuler imputation"
                  @click="annulerImputer(rowData.id)"
                >
                  <font-awesome-icon :icon="['fas', 'ban']" />
                </button>
                <button
                  v-if="hasEditPermission && rowData.statut == TRAVAIL_STATUT.ACCEPTE"
                  class="btn btn-outline-primary border-0"
                  :disabled="isSubmitting"
                  title="Imputer travail"
                  @click="imputer(rowData.id)"
                >
                  <font-awesome-icon :icon="['fas', 'file-invoice-dollar']" />
                </button>
              </template>
            </base-table>
          </template>
        </base-card>
      </div>
    </div>
  </stateful-filter>
</template>
