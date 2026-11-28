<script setup>
import permissions from "../composables/permissions.js";
import { computed, ref, watchEffect } from "vue";
import { useModalStore } from "../stores/common/Modal";
import { useSapeurStore } from "../stores/sapeur/Sapeur.js";
import { useTravailStore } from "../stores/travail/Travail.js";
import { useTravailTypeStore } from "../stores/travail/TravailType.js";
import { useUniteStore } from "../stores/common/Unite.js";
import { useExerciceComptableStore } from "../stores/comptabilite/ExerciceComptable.js";
import { useAuthStore } from "../stores/auth/Auth.js";
import ExerciceComptable from "/src/components/exercice_comptable/ExerciceComptable.vue";
import { useHasPermission } from "../composables/useHasPermission.js";
import {
  TRAVAIL_STATUT,
  travailStatut,
  travailStatutOptions,
  evenementVerrouille,
  lienTravail,
} from "../tools/travail.js";
import { useSubmit } from "../composables/useSubmit.js";

const authStore = useAuthStore();
const sapeurStore = useSapeurStore();
const travailStore = useTravailStore();
const travailTypeStore = useTravailTypeStore();
const uniteStore = useUniteStore();
const exerciceComptableStore = useExerciceComptableStore();

sapeurStore.fetchSapeurs();
uniteStore.fetchUnites();
travailTypeStore.fetchTravailTypes();

const loading = ref(false);
const selectedId = ref(null);

await exerciceComptableStore.fetchExercicesComptables();

watchEffect(async () => {
  loading.value = true;
  await travailStore.fetchTravaux(exerciceComptableStore.activeId);
  loading.value = false;
});

const activeSapeurId = computed(() => authStore.sapeurId);
const travaux = computed(() =>
  travailStore.liste.map((t) => ({
    ...t,
    travail_type: travailTypeStore.liste.find((e) => e.id == t.travail_type_id)?.designation,
    sapeur: sapeurStore.liste.find((s) => s.id == t.sapeur_id)?.nom_prenom,
    auteur: sapeurStore.liste.find((s) => s.id == t.auteur_id)?.nom_prenom,
    unite: uniteStore.liste.find(
      (u) => u.id == travailTypeStore.liste.find((e) => e.id == t.travail_type_id)?.type_unite_id,
    )?.unite,
    lien: lienTravail(t)?.libelle ?? "",
  })),
);
const sapeurs = computed(() => sapeurStore.liste);
const travailTypes = computed(() => travailTypeStore.liste);

const hasEditPermission = useHasPermission([
  permissions.FICHE_TRAVAIL.SAISIE_PERSO,
  permissions.FICHE_TRAVAIL.SAISIE_COMMUNE,
]);
const hasValidationPermission = useHasPermission(permissions.FICHE_TRAVAIL.VALIDATION);
const filteredSapeurs = computed(() => {
  const ids = new Set(travaux.value.map((i) => parseInt(i.sapeur_id)));
  return sapeurs.value.filter((t) => ids.has(t.id));
});
const filteredTravailTypes = computed(() => {
  const ids = new Set(travaux.value.map((i) => parseInt(i.travail_type_id)));
  return travailTypes.value.filter((t) => ids.has(t.id));
});
const selectedItem = computed(() => {
  return travaux.value.find((t) => t.id == selectedId.value);
});

// Boutons de la carte Actions : toujours affichés selon les droits, désactivés selon la fiche sélectionnée
// Fiche acceptée ou refusée : « Annuler l'examen » remplace « Traiter »
const estExaminee = computed(
  () =>
    selectedItem.value?.statut == TRAVAIL_STATUT.REFUSE ||
    selectedItem.value?.statut == TRAVAIL_STATUT.ACCEPTE,
);
const peutTraiter = computed(() => selectedItem.value?.statut == TRAVAIL_STATUT.EN_ATTENTE);
const peutAnnulerExamen = computed(
  () => estExaminee.value && !evenementVerrouille(selectedItem.value),
);
const peutSupprimer = computed(
  () =>
    selectedItem.value?.auteur_id == activeSapeurId.value &&
    selectedItem.value?.statut == TRAVAIL_STATUT.EN_ATTENTE &&
    !evenementVerrouille(selectedItem.value),
);

const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const select = (row) => (selectedId.value = row?.id);

const createTravail = () => showModal({ component: "ModalTravail" });

const updateTravail = (travail) => showModal({ component: "ModalTravail", data: travail });

const reviewTravail = (travail) => showModal({ component: "ModalReviewTravail", data: travail });

const cancelReviewTravail = async (travail) => {
  if (
    await confirm(
      "Voulez-vous vraiment annuler l'examen de ce travail ?",
      "Attention, la justification fournie lors de l'examen sera perdue.",
    )
  ) {
    await submit(
      () => travailStore.cancelReviewTravail(travail?.id),
      "Erreur lors de l'annulation de l'examen.",
      "Examen annulé.",
    );
  }
};

const supprimerTravail = async (travail) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce travail ?",
      "Attention, la suppression d'un travail est irréversible ! Toutes les données relatives à celui-ci seront supprimées définitivement.",
    )
  ) {
    await submit(
      () => travailStore.removeTravail(travail?.id),
      "Erreur lors de la suppression du travail.",
      "Travail supprimé.",
    );
  }
};

const onRowClass = (dataItem, isSelected) => {
  if (isSelected) {
    return;
  }
  const statutsClass = {
    [-1]: "theme-warning", // 'Refusé',
    0: "", // 'En attente',
    1: "theme-success", // 'Accepté'
    2: "theme-success", // 'Imputé'
  };
  return statutsClass[dataItem.statut];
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
  { title: "Lié à", key: "lien", slot: "lien" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <stateful-filter
    id="travaux"
    v-slot="{ setFilter, filters, filteredData, canReset, reset }"
    :data="travaux"
  >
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
                <span class="breadcrumb-link active">Fiche de travail</span>
              </li>
            </ol>
          </nav>
        </div>
        <div class="sm:col-6 d-flex justify-content-end">
          <exercice-comptable />
        </div>
      </div>
      <div class="row">
        <div class="md:col-3">
          <base-card title="Actions" body-class="d-grid gap-1">
            <template #body>
              <button
                v-if="hasEditPermission"
                class="btn-outline theme-primary"
                @click="createTravail"
              >
                Ajouter un travail
              </button>
              <button
                v-if="hasValidationPermission && !estExaminee"
                :disabled="!peutTraiter"
                class="btn-outline theme-success"
                @click="reviewTravail(selectedItem)"
              >
                Traiter
              </button>
              <button
                v-if="hasValidationPermission && estExaminee"
                :disabled="!peutAnnulerExamen || isSubmitting"
                class="btn-outline theme-warning"
                @click="cancelReviewTravail(selectedItem)"
              >
                Annuler l'examen
              </button>
              <button
                v-if="hasEditPermission"
                :disabled="!peutSupprimer || isSubmitting"
                class="btn-outline theme-danger"
                @click="supprimerTravail(selectedItem)"
              >
                Supprimer
              </button>
            </template>
          </base-card>
        </div>
        <div class="md:col-9">
          <base-card title="Filtres">
            <template #body>
              <div class="row">
                <base-select
                  class="mb-1 md:col-4"
                  display-key="nom_prenom"
                  base-option="<Sapeur>"
                  :options="filteredSapeurs"
                  :model-value="filters.sapeur_id"
                  @update:model-value="(value) => setFilter('sapeur_id', value)"
                />
                <base-select
                  class="mb-1 md:col-4"
                  base-option="<Type>"
                  :options="filteredTravailTypes"
                  :model-value="filters.travail_type_id"
                  @update:model-value="(value) => setFilter('travail_type_id', value)"
                />
                <base-select
                  class="md:col-4"
                  base-option="<Statut>"
                  :options="travailStatutOptions"
                  :model-value="filters.statut"
                  @update:model-value="(value) => setFilter('statut', value)"
                />
                <div v-if="canReset" class="md:col-4">
                  <button class="btn-sm btn-solid theme-warning w-100" @click="reset">
                    Réinitialiser
                  </button>
                </div>
              </div>
            </template>
          </base-card>
        </div>
      </div>
      <div class="row">
        <div class="md:col-12">
          <base-card>
            <template #body-table>
              <base-table
                :loading="loading"
                :fields="fields"
                :row-class="onRowClass"
                no-data="Aucun travail à afficher"
                :data="filteredData"
                show-count
                :selectable="true"
                @selected="select"
              >
                <template #statut="{ value }">
                  <status-badge :status="travailStatut(value)" />
                </template>
                <template #lien="{ rowData }">
                  <router-link v-if="lienTravail(rowData)" :to="lienTravail(rowData).route">
                    {{ lienTravail(rowData).libelle }}
                  </router-link>
                </template>
                <template #actions="{ rowData }">
                  <router-link
                    v-if="lienTravail(rowData)"
                    :to="lienTravail(rowData).route"
                    title="Voir l'intervention"
                    class="btn-sm btn-outline theme-secondary border-0"
                  >
                    <font-awesome-icon :icon="['fas', 'up-right-from-square']" />
                  </router-link>
                  <button
                    v-if="
                      hasEditPermission &&
                      rowData.auteur_id == activeSapeurId &&
                      rowData.statut == TRAVAIL_STATUT.EN_ATTENTE
                    "
                    :disabled="evenementVerrouille(rowData)"
                    title="Modifier"
                    class="btn-sm btn-outline theme-primary border-0"
                    @click="updateTravail(rowData)"
                  >
                    <font-awesome-icon :icon="['far', 'edit']" />
                  </button>
                  <button
                    v-if="
                      hasValidationPermission &&
                      (rowData.statut == TRAVAIL_STATUT.REFUSE ||
                        rowData.statut == TRAVAIL_STATUT.ACCEPTE)
                    "
                    :disabled="evenementVerrouille(rowData) || isSubmitting"
                    title="Annuler l'examen"
                    class="btn-sm btn-outline theme-warning border-0"
                    @click="cancelReviewTravail(rowData)"
                  >
                    <font-awesome-icon :icon="['fas', 'cancel']" />
                  </button>
                  <button
                    v-if="hasValidationPermission && rowData.statut == TRAVAIL_STATUT.EN_ATTENTE"
                    title="Examen"
                    class="btn-sm btn-outline theme-success border-0"
                    @click="reviewTravail(rowData)"
                  >
                    <font-awesome-icon :icon="['far', 'eye']" />
                  </button>
                  <button
                    v-if="
                      hasEditPermission &&
                      rowData.auteur_id == activeSapeurId &&
                      rowData.statut == TRAVAIL_STATUT.EN_ATTENTE
                    "
                    :disabled="evenementVerrouille(rowData) || isSubmitting"
                    title="Supprimer"
                    class="btn-sm btn-outline theme-danger border-0"
                    @click="supprimerTravail(rowData)"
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
