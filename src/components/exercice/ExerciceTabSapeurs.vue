<script setup>
import { computed, ref, watchEffect } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useExerciceStore } from "../../stores/exercice/Exercice.js";
import TravauxLies from "/src/components/travail/TravauxLies.vue";
import ExerciceOrphanSmsWarning from "/src/components/exercice/ExerciceOrphanSmsWarning.vue";
import { useExerciceCategorieStore } from "../../stores/exercice/ExerciceCategorie.js";
import { useExcuseTypeStore } from "../../stores/exercice/ExcuseType.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useModalStore } from "../../stores/common/Modal.js";
import ExerciceService from "../../services/ExerciceService";
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { EXERCICE_STATUT, exerciceStatut, noReviewReason } from "../../tools/exercice.js";
import { exportFileName } from "../../tools/index.js";
import { useDownload } from "../../composables/useDownload.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { STATUT } from "../../tools/sapeur.js";

const sapeurStore = useSapeurStore();
const localiteStore = useLocaliteStore();
const exerciceStore = useExerciceStore();
const exerciceCategorieStore = useExerciceCategorieStore();
const excuseTypeStore = useExcuseTypeStore();
const exerciceComptableStore = useExerciceComptableStore();

sapeurStore.fetchSapeurs();
localiteStore.fetchLocalites();
exerciceCategorieStore.fetchExerciceCategories();
exerciceComptableStore.fetchExercicesComptables();
excuseTypeStore.fetchExcuseTypes();

const { id } = defineProps({
  id: {
    type: String,
    default: "new",
  },
});

const presences = ref([]);
const dismissedWarning = ref(false);
const allConvoque = ref(false);

const loading = ref(false);
watchEffect(async () => {
  loading.value = true;
  await Promise.all([exerciceStore.fetchExercice(id), exerciceStore.fetchExerciceSapeurs(id)]);
  loading.value = false;
});

const sapeurs = computed(() => sapeurStore.liste);
watchEffect(() => {
  presences.value = exerciceStore.active.sapeurs
    .map((s) => {
      const sapeur = sapeurs.value.find((sap) => sap.id == s.sapeur_id);
      return {
        ...s,
        nom_prenom: sapeur?.nom_prenom ?? "...",
        // Sapeur ou civil actif : un civil peut aussi être convoqué
        actif: sapeur?.statut_sapeur === STATUT.ACTIF || sapeur?.statut_civil === STATUT.ACTIF,
      };
    })
    .sort((a, b) => a.nom_prenom.localeCompare(b.nom_prenom));
});

watchEffect(() => {
  const status = presences.value?.map((p) => (p.convoque === 1 ? true : false));
  allConvoque.value = status.length ? status.reduce((c2, c1) => (c1 === c2 ? c1 : "")) : false;
});

const excusesTypes = computed(() => excuseTypeStore.liste);

const hasPresencePermission = useHasPermission(permissions.EXERCICE.PRESENCE);
const hasValidationPermission = useHasPermission(permissions.EXERCICE.VALIDATION);
const activeExerciceData = computed(() => exerciceStore.active.data);

const canEditAbsence = computed(() => {
  // Possible de l'éditer si permission de validation ou si pas encore validé
  return (
    activeExerciceData.value.statut > EXERCICE_STATUT.ANNULE &&
    (hasValidationPermission.value ||
      (hasPresencePermission.value && activeExerciceData.value.statut <= EXERCICE_STATUT.A_VALIDER))
  );
});
const canEditPresence = computed(() => {
  return (
    activeExerciceData.value.statut > EXERCICE_STATUT.ANNULE &&
    ((hasPresencePermission.value &&
      activeExerciceData.value.statut <= EXERCICE_STATUT.A_VALIDER) ||
      (hasValidationPermission.value && activeExerciceData.value.statut <= EXERCICE_STATUT.VALIDE))
  );
});
const canValidate = computed(() => {
  return activeExerciceData.value.statut == EXERCICE_STATUT.A_VALIDER;
});

const statutActuel = computed(() => exerciceStatut(activeExerciceData.value.statut));
const amendable = computed(
  () =>
    exerciceCategorieStore.liste.find((c) => c.id == activeExerciceData.value.exercice_categorie_id)
      ?.amendable,
);

// Le bouton Valider n'est utile que pour un exercice en cours de saisie
// (1 = A saisir) ou déjà complet (2 = En attente de validation) : une fois
// annulé, validé ou imputé, il n'y a plus rien à valider.
const showValidateButton = computed(
  () =>
    hasValidationPermission.value &&
    [EXERCICE_STATUT.A_SAISIR, EXERCICE_STATUT.A_VALIDER].includes(activeExerciceData.value.statut),
);

// Symétrique de "Valider" : permet de revenir en arrière (Validé -> Saisi)
// sans passer par l'annulation complète de l'exercice, pour corriger une
// validation faite par erreur.
const showDevaliderButton = computed(
  () => hasValidationPermission.value && activeExerciceData.value.statut == EXERCICE_STATUT.VALIDE,
);

// Nombre de sapeurs convoqués dont la présence n'est pas encore renseignée :
// tant qu'il en reste, l'exercice reste au statut 1 (le passage à 2, qui
// débloque la validation, est automatique côté backend une fois toutes les
// présences saisies).
const nbConvoques = computed(() => presences.value.filter((p) => p.convoque).length);
const nbConvoquesSansPresence = computed(
  () => presences.value.filter((p) => p.convoque && !p.present && !p.absent && !p.remplace).length,
);

const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const { download } = useDownload();
const notify = useNotification();

// Colonnes du tableau : Nom + Convoqué + Présence (fusionne
// Présent/Absent/Remplacé) + Excuse + Statut. `key` sert uniquement de clé
// de tri/rendu ; la colonne présence n'est pas triable (tri neutre), son
// contenu réel étant fourni par son slot. Le travail en plus (ex-heures
// supplémentaires) se saisit en fiches de travail, dans la carte ci-dessous.
const fields = computed(() => [
  { title: "Nom", key: "nom_prenom" },
  {
    title: "Convoqué",
    key: "convoque",
    slot: "convoque",
    titleClass: "text-center",
    columnClass: "text-center",
  },
  {
    title: "Présence",
    key: "presence",
    slot: "presence",
    titleClass: "text-center",
    columnClass: "text-center",
  },
  {
    title: "Excuse",
    key: "excuse_type_id",
    slot: "excuse",
    titleClass: "text-center",
    columnClass: "text-center",
  },
  {
    title: "Statut",
    key: "excuse_statut",
    slot: "statut",
    titleClass: "text-center",
    columnClass: "text-center",
  },
]);

const selectAllConvoque = async (status) => {
  // Les sapeurs avec seulement une fiche de travail n'ont pas de ligne de présence
  const sapeurIds = presences.value.filter((p) => p.id).map((p) => p.sapeur_id);
  try {
    await exerciceStore.updateConvocations(id, sapeurIds, status);
    notifySuccess(sapeurIds.length);
  } catch (err) {
    notify.alert(err?.message || "Erreur lors de l'enregistrement");
  }
};
const validate = async () => {
  if (
    await confirm(
      "Valider l'exercice ?",
      "Une fois validé, les présences ne seront plus modifiables sans permission de validation. Voulez-vous continuer ?",
    )
  ) {
    await submit(
      () => exerciceStore.validerExercice(id),
      "Erreur lors de la validation de l'exercice.",
      "Exercice validé avec succès.",
    );
  }
};
const devalider = async () => {
  if (
    await confirm(
      "Annuler la validation ?",
      `L'exercice repassera au statut « ${exerciceStatut(EXERCICE_STATUT.A_VALIDER).label} » et redeviendra modifiable. Voulez-vous continuer ?`,
    )
  ) {
    await submit(
      () => exerciceStore.devaliderExercice(id),
      "Erreur lors de l'annulation de la validation.",
      "Validation annulée.",
    );
  }
};
const manageSapeurs = () => {
  let callback = (param) => {
    if (!param) {
      return;
    }
    const { ajoute, supprime } = param;
    if (ajoute === null || ajoute === undefined) {
      return;
    }

    return new Promise((resolve, reject) => {
      let newSapeurs = ajoute.map((s) => ({
        convoque: true,
        present: false,
        absent: false,
        remplace: false,
        excuse_type_id: null,
        sapeur_id: s,
        amende: false,
      }));

      //Sapeurs ajoutés
      if (newSapeurs.length > 0) {
        exerciceStore
          .addSapeurs(newSapeurs)
          .then(() => {
            if (supprime.length <= 0) {
              resolve();
            }
          })
          .catch(() => {
            reject("Erreur lors de l'opération");
          });
      }

      if (supprime.length > 0) {
        exerciceStore
          .removeSapeurs(supprime)
          .then(resolve)
          .catch(() => {
            reject("Erreur lors de l'opération");
          });
      }

      if (newSapeurs.length <= 0 && supprime.length <= 0) {
        resolve("Solved");
      }
    });
  };
  showModal({
    component: "ModalSapeurSelect",
    size: 1,
    callback,
    data: { ids: presences.value.map((s) => s.sapeur_id) },
  });
};
// Pendant un appel, un seul message à la fois : le premier succès s'affiche tout de suite,
// les suivants sont regroupés en un message à la fin de la période (durée d'affichage notify).
const SUCCESS_NOTIFICATION_WINDOW_MS = 5500;
let successNotificationTimer = null;
let pendingSuccessCount = 0;
const notifySuccess = (count = 1) => {
  if (successNotificationTimer) {
    pendingSuccessCount += count;
    return;
  }
  notify.success(count > 1 ? `${count} Modifications enregistrées` : "Modification enregistrée");
  successNotificationTimer = setTimeout(() => {
    successNotificationTimer = null;
    if (pendingSuccessCount > 0) {
      const groupedCount = pendingSuccessCount;
      pendingSuccessCount = 0;
      notifySuccess(groupedCount);
    }
  }, SUCCESS_NOTIFICATION_WINDOW_MS);
};
const savePresence = async (sapeur, hideNotification) => {
  const promise = exerciceStore.editPresenceExercice(sapeur.id, sapeur);
  if (!hideNotification) {
    try {
      await promise;
      return notifySuccess();
    } catch (err) {
      return notify.alert(err?.message || "Erreur lors de l'enregistrement");
    }
  } else {
    return promise;
  }
};
const selectConvoque = (sapeur) => {
  savePresence(sapeur);
};
const selectPresent = (sapeur) => {
  sapeur.present = 1;
  sapeur.remplace = 0;
  sapeur.absent = 0;
  sapeur.excuse_statut = 0;
  savePresence(sapeur);
};
const selectAbsent = (sapeur) => {
  sapeur.absent = 1;
  sapeur.remplace = 0;
  sapeur.present = 0;
  savePresence(sapeur);
};
const selectRemplace = (sapeur) => {
  sapeur.remplace = 1;
  sapeur.present = 0;
  sapeur.absent = 0;
  sapeur.excuse_statut = 0;
  savePresence(sapeur);
};

// Statut dérivé des 3 booléens, pour le groupe de boutons "Présence".
const presenceStatut = (sap) => (sap.present ? 1 : sap.absent ? 2 : sap.remplace ? 3 : undefined);
const presenceOptions = (sap) => [
  { value: 1, label: "Présent", color: "success", disabled: !canEditPresence.value },
  { value: 2, label: "Absent", color: "danger", disabled: !canEditPresence.value },
  {
    value: 3,
    label: "Remplacé",
    color: "warning",
    disabled: !canEditAbsence.value || (!canEditPresence.value && !!sap.present),
  },
];
const selectPresenceStatut = (sap, statut) => {
  if (statut === 1) selectPresent(sap);
  else if (statut === 2) selectAbsent(sap);
  else if (statut === 3) selectRemplace(sap);
};

const detailExcuse = (sapeur) => {
  if (!hasPresencePermission.value) {
    notify.warning("Permissions insuffisantes pour accéder au détails de l'excuse");
    return;
  }
  showModal({
    component: "ModalExcuse",
    data: sapeur,
    callback: async (presence) => {
      if (presence !== null && presence !== undefined) {
        presence.present = 0;
        presence.remplace = 0;
        try {
          await savePresence(presence, true);
        } catch (err) {
          // La modale reste ouverte : la liste n'affiche pas une excuse non enregistrée
          notify.alert(err?.message || "Erreur lors de l'enregistrement de l'excuse.");
          return false;
        }
        notifySuccess();
        presences.value = presences.value.map((p) =>
          parseInt(p.id) == parseInt(presence.id) ? presence : p,
        );
      }
    },
  });
};
const addExcuse = (sapeur) =>
  showModal({
    component: "ModalExcuse",
    data: sapeur,
    callback: async (presence) => {
      if (presence !== null && presence !== undefined) {
        presence.present = 0;
        presence.absent = 1;
        presence.remplace = 0;
        try {
          await savePresence(presence, true);
        } catch (err) {
          // La modale reste ouverte : la liste n'affiche pas une excuse non enregistrée
          notify.alert(err?.message || "Erreur lors de l'enregistrement de l'excuse.");
          return false;
        }
        notifySuccess();
        presences.value = presences.value.map((p) =>
          parseInt(p.id) == parseInt(presence.id) ? presence : p,
        );
      }
    },
  });

const removeExcuse = async (presence) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cette excuse ?",
      "Attention, la suppression d'une excuse est irréversible ! Toutes les données relatives à celle-ci seront supprimées définitivement.",
    )
  ) {
    await submit(
      () => exerciceStore.removeExcuse(presence.exercice_id, presence.sapeur_id),
      "Erreur lors de la suppression de l'excuse.",
      "Excuse supprimée.",
    );
  }
};

const downloadJustificatif = (sapeur) => {
  if (!hasPresencePermission.value) {
    notify.warning("Permissions insuffisantes pour accéder au détails de l'excuse");
    return;
  }
  download(
    () =>
      ExerciceService.downloadExcuseJustificatif(
        sapeur.exercice_id,
        sapeur.sapeur_id,
        "justificatif_" + sapeur.justificatif_filename,
      ),
    "Erreur lors du chargement du justificatif",
  );
};

const exerciceFileName = (sujet) =>
  exportFileName(
    [sujet, activeExerciceData.value?.designation, activeExerciceData.value?.date],
    "pdf",
  );
const listePresences = () => {
  download(
    () => ExerciceService.downloadListPresence(id, exerciceFileName("liste-presence")),
    "Erreur lors de la génération du fichier pdf, contactez l'administrateur système",
  );
};
const listeAppel = () => {
  download(
    () => ExerciceService.downloadListAppel(id, exerciceFileName("liste-appel")),
    "Erreur lors de la génération du fichier pdf, contactez l'administrateur système",
  );
};

const statuts = [
  { id: -2, designation: "Amendée" },
  { id: -1, designation: "Refusée" },
  { id: 0, designation: "A traiter" },
  { id: 1, designation: "Acceptée" },
];
</script>

<template>
  <div
    v-if="!dismissedWarning && canEditAbsence && !canEditPresence"
    class="alert alert-dismissible alert-warning"
  >
    <button
      aria-label="Fermer"
      type="button"
      class="btn-close"
      data-bs-dismiss="alert"
      @click="dismissedWarning = true"
    ></button>
    Exercice déjà imputé, uniquement possible de modifier le type d'absence et la mise à l'amende.
  </div>
  <exercice-orphan-sms-warning
    v-if="!loading"
    :exercice-id="id"
    :presence-sapeur-ids="presences.map((p) => p.sapeur_id)"
  />
  <div class="row">
    <div v-if="hasPresencePermission" class="col-12 col-sm-6 col-lg-4 col-xl-3">
      <base-card title="Actions" body-class="d-grid gap-1">
        <template #body>
          <button
            class="btn btn-outline-primary"
            :disabled="!canEditPresence"
            @click="manageSapeurs"
          >
            Gérer la liste des sapeurs
          </button>
        </template>
      </base-card>
    </div>
    <div class="col-12 col-sm-6 col-lg-4 col-xl-3">
      <base-card title="Impressions" body-class="d-grid gap-1">
        <template #body>
          <button class="btn btn-outline-primary" @click="listePresences">
            <font-awesome-icon :icon="['far', 'file-pdf']" class="me-1" />
            Liste de présence
          </button>
          <button class="btn btn-outline-primary" @click="listeAppel">
            <font-awesome-icon :icon="['far', 'file-pdf']" class="me-1" />
            Liste d'appel
          </button>
        </template>
      </base-card>
    </div>
    <div class="col-12">
      <base-card title="Présences" header-class="d-flex flex-wrap align-items-center gap-2">
        <template #header>
          <base-checkbox
            v-if="hasPresencePermission"
            class="mb-0"
            label="Tout convoquer"
            :model-value="allConvoque"
            :disabled="!canEditPresence"
            @update:model-value="selectAllConvoque"
          />
          <div class="ms-md-auto d-flex flex-wrap align-items-center gap-2">
            <status-badge :status="statutActuel" />
            <span
              v-if="activeExerciceData.statut == EXERCICE_STATUT.A_SAISIR && nbConvoques > 0"
              class="text-muted small"
            >
              {{ nbConvoques - nbConvoquesSansPresence }}/{{ nbConvoques }} présences saisies
            </span>
            <button
              v-if="showValidateButton"
              class="btn btn-sm"
              :class="canValidate ? 'btn-primary' : 'btn-outline-primary'"
              :disabled="!canValidate || isSubmitting"
              :title="
                canValidate
                  ? 'Valider cet exercice'
                  : `Encore ${nbConvoquesSansPresence} sapeur(s) convoqué(s) sans présence renseignée`
              "
              @click="validate"
            >
              <font-awesome-icon :icon="['fas', 'check']" class="me-1" />
              Valider
            </button>
            <button
              :disabled="isSubmitting"
              v-if="showDevaliderButton"
              class="btn btn-sm btn-outline-warning"
              title="Repasser l'exercice en attente de validation"
              @click="devalider"
            >
              <font-awesome-icon :icon="['fas', 'rotate-left']" class="me-1" />
              Annuler la validation
            </button>
          </div>
        </template>
        <template #body-table>
          <base-table
            class="tableau-presences"
            :loading="loading"
            :fields="fields"
            :data="presences"
            :row-class="(row) => (!row.actif ? 'table-danger' : '')"
            no-data="Aucun sapeur"
            hide-download
          >
            <template #convoque="{ rowData: sap }">
              <!-- base-checkbox enveloppe l'input dans un <div class="form-check">
                   (bloc, positionnement flottant Bootstrap) : contrairement à un
                   <input> brut, `text-align: center` sur le <td> ne le centre pas.
                   Un conteneur flex le fait explicitement. -->
              <div class="d-flex justify-content-center">
                <base-checkbox
                  aria-label="Convoqué"
                  :model-value="sap.convoque"
                  :true-value="1"
                  :false-value="0"
                  :disabled="!canEditPresence"
                  @update:model-value="
                    (val) => {
                      sap.convoque = val;
                      selectConvoque(sap);
                    }
                  "
                />
              </div>
            </template>

            <template #presence="{ rowData: sap }">
              <base-radio
                button-style
                size="sm"
                :options="presenceOptions(sap)"
                :model-value="presenceStatut(sap)"
                @update:model-value="(statut) => selectPresenceStatut(sap, statut)"
              />
            </template>

            <template #excuse="{ rowData: sap }">
              <span
                v-if="sap.excuse_type_id && sap.excuse_type_id !== true"
                class="badge rounded-pill text-bg-primary"
                :class="{
                  'text-bg-danger': sap.excuse_statut == -2,
                  'text-bg-warning': sap.excuse_statut == -1,
                  'text-bg-secondary': sap.excuse_statut == 0,
                  'text-bg-success': sap.excuse_statut == 1,
                }"
                @click="detailExcuse(sap)"
                >{{ excusesTypes.find((e) => e.id == sap.excuse_type_id)?.designation }}</span
              >
              <button
                v-if="sap.justificatif_path"
                aria-label="Télécharger le justificatif"
                class="btn"
                @click="downloadJustificatif(sap)"
              >
                <font-awesome-icon :icon="['far', 'file-pdf']" />
              </button>
              <button
                v-if="!sap.excuse_type_id"
                aria-label="Ajouter une excuse"
                class="btn btn-outline-primary border-0"
                :disabled="!hasPresencePermission"
                @click="addExcuse(sap)"
              >
                <font-awesome-icon :icon="['fas', 'plus']" />
              </button>
              <button
                v-else
                aria-label="Supprimer"
                class="btn btn-outline-danger border-0"
                :disabled="!hasPresencePermission || isSubmitting"
                @click="removeExcuse(sap)"
              >
                <font-awesome-icon :icon="['far', 'trash-alt']" />
              </button>
            </template>

            <template #statut="{ rowData: sap }">
              <span
                v-if="sap.absent && noReviewReason(activeExerciceData, sap, amendable)"
                class="badge rounded-pill text-bg-info border"
                @click="detailExcuse(sap)"
                >{{ noReviewReason(activeExerciceData, sap, amendable) }}</span
              >
              <span
                v-else-if="sap.absent"
                class="badge rounded-pill text-bg-primary"
                :class="{
                  'text-bg-danger': sap.excuse_statut == -2,
                  'text-bg-warning': sap.excuse_statut == -1,
                  'text-bg-secondary': sap.excuse_statut == 0,
                  'text-bg-success': sap.excuse_statut == 1,
                }"
                @click="detailExcuse(sap)"
                >{{ statuts.find((s) => s.id == sap.excuse_statut)?.designation }}</span
              ><span v-else></span>
            </template>

            <template #foot="{ data }">
              <tr>
                <th>Nb sapeurs : {{ data.length }}</th>
                <th class="text-center">{{ data.filter((s) => s.convoque).length }}</th>
                <th class="text-center presence-totaux">
                  <span class="text-success"
                    >{{ data.filter((s) => s.present).length }} présents</span
                  >
                  <span class="text-danger">{{ data.filter((s) => s.absent).length }} absents</span>
                  <span class="text-warning"
                    >{{ data.filter((s) => s.remplace).length }} remplacés</span
                  >
                </th>
                <th class="text-center">
                  {{ data.filter((s) => s.excuse_type_id).length }} excusé(s)
                </th>
                <th class="text-center">{{ data.filter((s) => s.amende).length }} amende(s)</th>
              </tr>
            </template>
          </base-table>
        </template>
      </base-card>
    </div>
    <TravauxLies genre="exercice" :id="id" :evenement="exerciceStore.active.data" />
  </div>
</template>

<style scoped>
.tableau-presences :deep(thead) {
  position: sticky;
  top: 0;
  z-index: 12;
  background-color: var(--bs-table-bg);
}

.presence-totaux {
  display: flex;
  flex-direction: column;
  gap: 2px;
  align-items: center;
}
</style>
