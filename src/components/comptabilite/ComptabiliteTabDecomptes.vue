<script setup>
import { computed, ref, watchEffect } from "vue";
import { ecritureTypeLabel } from "../../tools/comptabilite.js";
import { useNotification } from "../../composables/useNotification.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useDecompteStore } from "../../stores/comptabilite/Decompte.js";
import { useModalStore } from "../../stores/common/Modal.js";
import DecompteService from "/src/services/DecompteService.js";

import GenericDetailsRow from "../table/GenericDetailsRow.vue";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { formatNumber } from "../../tools/formatters.js";
import { exportFileName } from "../../tools/index.js";
import { useDownload } from "../../composables/useDownload.js";
import { useSubmit } from "../../composables/useSubmit.js";

const sapeurStore = useSapeurStore();
const uniteStore = useUniteStore();
const exerciceComptableStore = useExerciceComptableStore();
const decompteStore = useDecompteStore();

await exerciceComptableStore.fetchExercicesComptables();

sapeurStore.fetchSapeurs();
uniteStore.fetchUnites();

const activeExerciceComptableId = computed(() => exerciceComptableStore.activeId);

const loading = ref(false);
watchEffect(async () => {
  loading.value = true;
  await decompteStore.fetchDecomptes(activeExerciceComptableId.value);
  loading.value = false;
});

const selectedId = ref(null);
const selected = (row) => (selectedId.value = row?.id ?? null);

const exercicesComptables = computed(() => exerciceComptableStore.liste);
const sapeurs = computed(() => sapeurStore.liste);
const decomptes = computed(() => decompteStore.liste);
const unites = computed(() => uniteStore.liste);
const hasEditPermission = useHasPermission(permissions.COMPTABILITE.MODIFICATION);
const computedData = computed(() =>
  decomptes.value.map((d) => ({
    ...d,
    cotisationsPatronales:
      Number(d.af_total) +
      Number(d.formation_professionnelle_total) +
      Number(d.frais_administration_avs_total),
    getData: () => DecompteService.getEcritures(d.id),
  })),
);

const cotisationsPatronalesDetail = (decompte) =>
  [
    `Allocations familiales : ${formatNumber(decompte.af_total)}`,
    `Formation professionnelle : ${formatNumber(decompte.formation_professionnelle_total)}`,
    `Frais d'administration AVS : ${formatNumber(decompte.frais_administration_avs_total)}`,
  ].join("\n");

const notify = useNotification();
const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const { download } = useDownload();

const supprimer = async (decompteId) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce décompte ?",
      "Attention, la suppression d'un décompte est irréversible ! Il vous sera cependant possible de générer un nouveau décompte incluant les écritures de ce décompte.",
    )
  ) {
    await submit(
      () => decompteStore.removeDecompte(decompteId),
      "Impossible d'effectuer cette action",
      "Décompte supprimé.",
    );
  }
};
const impressionResumeParSapeur = () => {
  const annee = exercicesComptables.value.find(
    (e) => e.id == activeExerciceComptableId.value,
  )?.annee;

  download(
    () =>
      DecompteService.downloadResumeParSapeur(
        activeExerciceComptableId.value,
        exportFileName(["resume-par-sapeur", annee], "pdf"),
      ),
    "Erreur lors de la génération du résumé par sapeur",
  );
};
const impressionStandard = (decompteId) => {
  const decompte = decomptes.value.find((d) => d.id == decompteId);

  download(
    () =>
      DecompteService.downloadDecompte(
        decompteId,
        exportFileName(["decompte", decompte?.date], "pdf"),
      ),
    "Erreur lors de la génération du décompte",
  );
};
const impressionParSapeur = (decompteId) => {
  const decompte = decomptes.value.find((d) => d.id == decompteId);

  download(
    () =>
      DecompteService.downloadDecompteParSapeur(
        decompteId,
        exportFileName(["decompte-par-sapeur", decompte?.date], "pdf"),
      ),
    "Erreur lors de la génération du décompte par sapeur",
  );
};
const impressionParCompte = (decompteId) => {
  const decompte = decomptes.value.find((d) => d.id == decompteId);

  download(
    () =>
      DecompteService.downloadDecompteParCompte(
        decompteId,
        exportFileName(["decompte-par-compte", decompte?.date], "pdf"),
      ),
    "Erreur lors de la génération du fichier pdf, contactez l'administrateur système",
  );
};
const iso20022Decompte = (decompteId) => {
  const decompte = decomptes.value.find((d) => d.id == decompteId);

  download(
    () =>
      DecompteService.downloadIso20022PourDecompte(
        decompteId,
        exportFileName(["decompte-iso20022", decompte?.date], "xml"),
      ),
    "Erreur lors de la génération du fichier ISO20022, contactez l'administrateur système",
  );
};
const excelAFacturer = (decompteId) => {
  const decompte = decomptes.value.find((d) => d.id == decompteId);

  download(
    () =>
      DecompteService.downloadExcelAFacturer(
        decompteId,
        exportFileName(["decompte-a-facturer", decompte?.date], "xlsx"),
      ),
    "Erreur lors de la génération du fichier excel, contactez l'administrateur système",
  );
};
const exportEcritures = (decompteId) => {
  const decompte = decomptes.value.find((d) => d.id == decompteId);

  download(
    () =>
      DecompteService.downloadExcelEcritures(
        decompteId,
        exportFileName(["decompte-ecritures", decompte?.date], "xlsx"),
      ),
    "Erreur lors de la génération du fichier excel, contactez l'administrateur système",
  );
};
const certificatsDeSalaire = () => {
  if (decomptes.value.length === 0) {
    return notify.warning("Impossible de générer les certificats de salaire sans décompte !");
  }

  const annee = exercicesComptables.value.find(
    (e) => e.id == activeExerciceComptableId.value,
  )?.annee;

  download(
    () =>
      DecompteService.downloadCertificatSalaires(
        activeExerciceComptableId.value,
        exportFileName(["certificats-salaire", annee], "pdf"),
      ),
    "Erreur lors de la génération des certificats de salaire, contactez l'administrateur système",
  );
};
const generer = () => showModal({ component: "ModalDecompte", data: {} });

const detailRowOptions = {
  fields: [
    { title: "Designation", key: "designation" },
    { title: "Date", key: "date", type: Date },
    {
      title: "Sapeur",
      key: "sapeur_id",
      formatter: (sapeurId) => sapeurs.value.find((e) => e.id == sapeurId)?.nom_prenom,
    },
    {
      title: "Quantité",
      key: "quantite",
      type: Number,
      titleClass: "text-center",
      columnClass: "text-end",
    },
    {
      title: "Unité",
      key: "type_unite_id",
      formatter: (id) => unites.value.find((u) => u.id == id)?.abreviation,
    },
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
      type: Number,
      titleClass: "text-center",
      columnClass: "text-end",
    },
    {
      title: "Type",
      key: "type",
      formatter: ecritureTypeLabel,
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
  { title: "Designation", key: "designation" },
  { title: "Date", key: "date", type: Date },
  {
    title: "A payer",
    key: "a_payer_total",
    type: Number,
    titleClass: "text-center",
    columnClass: "text-end",
  },
  {
    title: "A facturer",
    key: "a_facturer_total",
    type: Number,
    titleClass: "text-center",
    columnClass: "text-end",
  },
  { title: "Déductions", key: "deduction", type: Boolean },
  {
    title: "Cotisations AVS",
    key: "avs_total",
    type: Number,
    titleClass: "text-center",
    columnClass: "text-end",
  },
  {
    title: "Cotisations AC",
    key: "ac_total",
    type: Number,
    titleClass: "text-center",
    columnClass: "text-end",
  },
  {
    title: "Cotisations patronales",
    key: "cotisationsPatronales",
    slot: "cotisationsPatronales",
    // Montant brut pour l'export CSV, la mise en forme est faite dans le slot
    formatter: (value) => value.toFixed(2),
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
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <div class="row">
    <div v-if="hasEditPermission" class="col-12 col-sm-6 col-lg-4 col-xl-3">
      <base-card title="Actions" body-class="d-grid gap-1">
        <template #body>
          <button class="btn btn-outline-primary" @click="generer">Nouveau</button>
          <button
            class="btn btn-outline-danger"
            :disabled="!selectedId || isSubmitting"
            @click="supprimer(selectedId)"
          >
            Supprimer
          </button>
        </template>
      </base-card>
    </div>
    <div class="col-12 col-sm-6 col-lg-8 col-xl-6">
      <base-card title="Impressions" body-class="row g-2">
        <template #body>
          <div class="col-6">
            <button
              class="btn btn-outline-primary col-12"
              :disabled="!selectedId"
              @click="impressionStandard(selectedId)"
            >
              Impression simple
            </button>
          </div>
          <div class="col-6">
            <button
              class="btn btn-outline-primary col-12"
              :disabled="!selectedId"
              @click="impressionParSapeur(selectedId)"
            >
              Impression par sapeur
            </button>
          </div>
          <div class="col-6">
            <button
              class="btn btn-outline-primary col-12"
              :disabled="!selectedId"
              @click="iso20022Decompte(selectedId)"
            >
              Fichier de paiement (ISO20022)
            </button>
          </div>
          <div class="col-6">
            <button
              class="btn btn-outline-primary col-12"
              :disabled="!selectedId"
              @click="excelAFacturer(selectedId)"
            >
              A facturer (Excel)
            </button>
          </div>
          <div class="col-6">
            <button class="btn btn-outline-primary col-12" @click="impressionResumeParSapeur">
              Résumé complet par sapeur
            </button>
          </div>
          <div class="col-6">
            <button class="btn btn-outline-primary col-12" @click="certificatsDeSalaire()">
              Certificats de salaire
            </button>
          </div>
        </template>
      </base-card>
    </div>

    <div class="col-12 col-sm-3 col-lg-4 col-xl-3">
      <base-card title="Export" body-class="row g-2">
        <template #body>
          <button
            class="btn btn-outline-primary col-12"
            :disabled="!selectedId"
            @click="exportEcritures(selectedId)"
          >
            Ecritures (Excel)
          </button>
        </template>
      </base-card>
    </div>
    <div class="col-12">
      <base-card title="Décomptes">
        <template #header>
          <button class="btn btn-primary" @click.prevent="generer">Nouveau</button>
        </template>
        <template #body-table>
          <base-table
            :fields="fields"
            :data="computedData"
            :selectable="true"
            :detail-row-column="true"
            no-data="Aucun décompte existant pour l'instant, cliquez sur le bouton 'nouveau' pour en générer un."
            @selected="selected"
          >
            <template #detail-row="{ rowData }">
              <generic-details-row :options="detailRowOptions" :row-data="rowData" />
            </template>
            <template #cotisationsPatronales="{ rowData }">
              <span :title="cotisationsPatronalesDetail(rowData)">
                {{ formatNumber(rowData.cotisationsPatronales) }}
              </span>
            </template>
            <template #actions="{ rowData }">
              <!-- <button aria-label="Modifier" type="button" class="btn btn-outline-primary border-0">
              <font-awesome-icon :icon="['far', 'edit']" />
            </button>-->
              <button
                aria-label="Supprimer"
                :disabled="isSubmitting"
                v-if="hasEditPermission"
                type="button"
                class="btn btn-outline-danger border-0"
                @click="supprimer(rowData.id)"
              >
                <font-awesome-icon :icon="['far', 'trash-alt']" />
              </button>
            </template>
          </base-table>
        </template>
      </base-card>
    </div>
  </div>
</template>
