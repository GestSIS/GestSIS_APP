<script setup>
import { computed, ref } from "vue";
import { useNotification } from "../composables/useNotification.js";
import { useDownload } from "../composables/useDownload.js";
import { useSapeurStore } from "../stores/sapeur/Sapeur.js";
import { useMedecinStore } from "../stores/controleMedical/Medecin.js";
import { useControleMedicalTypeStore } from "../stores/controleMedical/ControleMedicalType.js";
import { useModalStore } from "../stores/common/Modal";
import permissions from "../composables/permissions.js";

import ControlesMedicauxService from "/src/services/ControlesMedicauxService.js";
import SapeurService from "/src/services/SapeurService.js";
import { useHasPermission } from "../composables/useHasPermission.js";
import { useControleMedicalStore } from "../stores/controleMedical/ControleMedical.js";
import { useSubmit } from "../composables/useSubmit.js";
import { STATUT } from "../tools/sapeur.js";

const sapeurStore = useSapeurStore();
const medecinStore = useMedecinStore();
const controleMedicalStore = useControleMedicalStore();
const controleMedicalTypeStore = useControleMedicalTypeStore();

const loadSapeurs = sapeurStore.fetchSapeurs();
const loadMedecins = medecinStore.fetchMedecins();
const loadControlesMedicauxTypes = controleMedicalTypeStore.fetchTypes();
const loadControlesMedicaux = controleMedicalStore.fetchControlesMedicaux();

await Promise.all([loadSapeurs, loadMedecins, loadControlesMedicauxTypes, loadControlesMedicaux]);

const latest = ref(true);
const loading = ref(false);
const selectedItem = ref(null);

const sapeurs = computed(() => sapeurStore.liste);
const types = computed(() => controleMedicalTypeStore.liste);
const medecins = computed(() => medecinStore.liste);
const controlesMedicaux = computed(() => controleMedicalStore.liste);

const hasSmsEnvoiePermission = useHasPermission(permissions.SMS.ENVOIE);
const hasEditPermission = useHasPermission(permissions.CONTROLE_MEDICAL.MODIFICATION);

const computedData = computed(() => {
  const now = Date.now();
  const data = controlesMedicaux.value
    .map((s) => {
      const sapeur = sapeurs.value.find((sap) => sap.id == s.sapeur_id);
      const age = Math.floor(
        (now - new Date(sapeur?.date_naissance || 0).getTime()) / 1000 / (60 * 60 * 24) / 365.25,
      );
      return {
        ...s,
        sapeur: sapeur?.nom_prenom,
        sapeurActif: sapeur?.statut_sapeur === STATUT.ACTIF,
        age,
        type: types.value.find((t) => t.id == s.controle_medical_type_id)?.designation,
        medecin: medecins.value.find((m) => m.id == s.medecin_id)?.designation,
      };
    })
    .filter((c) => c.sapeurActif)
    .sort(
      (a, b) => a.sapeur.localeCompare(b.sapeur) || b.consultation.localeCompare(a.consultation),
    );

  // Additional filter check
  if (!latest.value) {
    return data;
  }

  const index = new Set();
  return data.reduce((acc, e) => {
    if (!index.has(e.sapeur + "_" + e.controle_medical_type_id)) {
      index.add(e.sapeur + "_" + e.controle_medical_type_id);
      acc.push(e);
    }
    return acc;
  }, []);
});
const filteredTypes = computed(() => {
  const ids = new Set(controlesMedicaux.value.map((e) => e.controle_medical_type_id));
  return types.value.filter((t) => ids.has(t.id));
});
const filteredMedecins = computed(() => {
  const ids = new Set(controlesMedicaux.value.map((e) => e.medecin_id));
  return medecins.value.filter((t) => ids.has(t.id));
});
const filteredAnneesConsultation = computed(() => {
  return new Set(
    controlesMedicaux.value
      .map((e) => e.consultation)
      .filter((e) => e)
      .map((d) => new Date(d).getFullYear())
      .sort()
      .reverse(),
  );
});
const filteredAnneesExpiration = computed(() => {
  return new Set(
    controlesMedicaux.value
      .map((e) => e.validite)
      .filter((e) => e)
      .map((d) => new Date(d).getFullYear())
      .sort()
      .reverse(),
  );
});

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const selected = (item) => (selectedItem.value = item);
const downloadJustificatif = ({ id, filename }) =>
  download(
    () => ControlesMedicauxService.downloadJustificatif(id, filename),
    "Erreur lors du téléchargement du justificatif.",
  );

const notify = useNotification();
const { download } = useDownload();
const sms = async (controleMedicaux) => {
  if (!hasSmsEnvoiePermission.value) {
    notify.alert("Permission manquante, vous n'avez pas les droits suffisant pour l'envoie de SMS");
    return;
  }

  const { ok, data: telephones } = await submit(
    () => SapeurService.getSapeursTelephones(),
    "Erreur lors de la récupération des téléphones.",
  );
  if (!ok) {
    return;
  }
  const ids = new Set(controleMedicaux.map((c) => c.sapeur_id));
  const sap = sapeurs.value
    .filter((e) => ids.has(e.id))
    .map((s) => ({
      ...s,
      telephones: telephones.find((t) => t.id == s.id)?.telephones,
    }));
  showModal({
    component: "ModalSms",
    size: 1,
    data: sap,
  });
};
const email = (controleMedicaux) => {
  const ids = new Set(controleMedicaux.map((c) => c.sapeur_id));
  const sap = sapeurs.value.filter((e) => ids.has(e.id));

  const link = document.createElement("a");
  link.href =
    "mailto:?bcc=" +
    sap
      .map((s) => s?.email)
      .filter((s) => s)
      .join(", ");
  link.click();
};
const supprimer = async (controle) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce contrôle médical ?",
      "Attention, la suppression d'un contrôle est irréversible ! Il vous sera cependant possible d'en ajouter un nouveau'.",
    )
  ) {
    await submit(
      () => controleMedicalStore.removeControleMedical(controle.id),
      "Erreur lors de la suppression du contrôle médical.",
      "Contrôle médical supprimé.",
    );
  }
};

const onRowClass = (dataItem, isSelected) => {
  if (isSelected) {
    return;
  }

  if ((dataItem.validite && Date.parse(dataItem.validite) < new Date()) || !dataItem.accepter) {
    return "table-danger";
  }
};
const onAnneeFilter = (setFilter, key, value) => {
  if (parseInt(value)) {
    setFilter(key, (e) => e && new Date(e).getFullYear() == value);
  } else {
    setFilter(key, undefined);
  }
};

const fields = [
  { title: "Sapeur", key: "sapeur" },
  { title: "Age", key: "age" },
  { title: "Type", key: "type" },
  { title: "Medecin", key: "medecin" },
  { title: "Consultation", key: "consultation", type: Date },
  { title: "Validité", key: "validite", type: Date },
  { title: "Designation", key: "designation" },
  { title: "Accepté", key: "accepter", type: Boolean },
  // { title: 'En cours', key: 'en_cours', type: Boolean },
  {
    title: "Doc",
    key: "doc",
    slot: "doc",
    titleClass: "align-middle text-center",
    columnClass: "align-middle text-center",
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
    id="controles-medicaux"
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
              <li class="breadcrumb-item active" aria-current="page">Contrôles Medicaux</li>
            </ol>
          </nav>
        </div>
      </div>
      <div class="row">
        <div class="col-md-3">
          <base-card title="Actions" body-class="d-grid gap-2">
            <template #body>
              <router-link
                v-if="hasEditPermission"
                v-slot="{ navigate }"
                custom
                :to="{ name: 'controle-medical', params: { id: 'ajout' } }"
              >
                <button class="btn btn-outline-primary" @click="navigate">
                  Ajouter un contrôle
                </button>
              </router-link>
              <router-link
                v-slot="{ navigate }"
                custom
                :to="'/controles-medicaux/' + selectedItem?.id"
              >
                <button :disabled="!selectedItem" class="btn btn-outline-primary" @click="navigate">
                  {{ hasEditPermission ? "Modifier" : "Voir" }}
                </button>
              </router-link>
              <div class="row">
                <div class="col-6">
                  <button
                    class="btn btn-outline-primary col-12"
                    :disabled="isSubmitting"
                    @click="sms(filteredData)"
                  >
                    SMS
                  </button>
                </div>
                <div class="col-6">
                  <button class="btn btn-outline-primary col-12" @click="email(filteredData)">
                    Email
                  </button>
                </div>
              </div>
            </template>
          </base-card>
        </div>
        <div class="col-md-3">
          <base-card title="Impressions" body-class="d-grid gap-2">
            <template #body>
              <button
                :disabled="!selectedItem?.filename"
                class="btn btn-outline-primary"
                @click="downloadJustificatif(selectedItem)"
              >
                Justificatif
              </button>
            </template>
          </base-card>
        </div>
        <div class="col-md-6">
          <search aria-label="Filtres">
            <base-card title="Filtres">
              <template #body>
                <div class="row">
                  <div class="col-md-12">
                    <base-checkbox
                      class="mb-2"
                      v-model="latest"
                      label="Derniers contrôles de chaque sapeurs"
                    />
                  </div>
                  <div class="col-md-6">
                    <base-select
                      base-option="<Type>"
                      aria-label="Type"
                      :options="filteredTypes"
                      :model-value="filters.controle_medical_type_id"
                      @update:model-value="(v) => setFilter('controle_medical_type_id', v)"
                    />
                  </div>
                  <div class="col-md-6">
                    <base-select
                      base-option="<Médecin>"
                      aria-label="Médecin"
                      :options="filteredMedecins"
                      :model-value="filters.medecin_id"
                      @update:model-value="(v) => setFilter('medecin_id', v)"
                    />
                  </div>
                </div>
                <div class="row mt-2">
                  <div class="col-md-6">
                    <base-select
                      base-option="<Année de consultation>"
                      aria-label="Année de consultation"
                      :options="
                        [...filteredAnneesConsultation].map((annee) => ({
                          id: annee,
                          designation: annee,
                        }))
                      "
                      :model-value="filters.consultation"
                      @update:model-value="(v) => onAnneeFilter(setFilter, 'consultation', v)"
                    />
                  </div>
                  <div class="col-md-6">
                    <base-select
                      base-option="<Année de validité>"
                      aria-label="Année de validité"
                      :options="
                        [...filteredAnneesExpiration].map((annee) => ({
                          id: annee,
                          designation: annee,
                        }))
                      "
                      :model-value="filters.validite"
                      @update:model-value="(v) => onAnneeFilter(setFilter, 'validite', v)"
                    />
                  </div>
                  <div v-if="canReset" class="col-md-6 mt-2">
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
          <base-card title="Liste des contrôles médicaux">
            <template #body-table>
              <base-table
                :loading="loading"
                :fields="fields"
                no-data="Aucun contrôle médical à afficher"
                :row-class="onRowClass"
                :data="filteredData"
                show-count
                :selectable="true"
                @selected="selected"
              >
                <template #doc="{ rowData }">
                  <button
                    v-if="rowData.filename"
                    aria-label="Télécharger le justificatif"
                    class="btn"
                    @click="downloadJustificatif(rowData)"
                  >
                    <font-awesome-icon :icon="['far', 'file-pdf']" />
                  </button>
                </template>
                <template #actions="{ rowData }">
                  <router-link
                    aria-label="Modifier"
                    v-slot="{ navigate }"
                    :to="{
                      name: 'controle-medical',
                      params: { id: rowData.id },
                    }"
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
                    aria-label="Supprimer"
                    :disabled="isSubmitting"
                    v-if="hasEditPermission"
                    type="button"
                    class="btn btn-outline-danger border-0"
                    @click="supprimer(rowData)"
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
