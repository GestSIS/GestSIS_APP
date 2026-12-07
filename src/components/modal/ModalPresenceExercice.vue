<script setup>
import { computed, ref } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useExcuseTypeStore } from "../../stores/exercice/ExcuseType.js";
import { useExerciceCategorieStore } from "../../stores/exercice/ExerciceCategorie.js";
import { useModalStore } from "../../stores/common/Modal.js";
import ExerciceService from "../../services/ExerciceService";
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useExerciceStore } from "../../stores/exercice/Exercice.js";
import { exportFileName } from "../../tools/index.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { EXERCICE_STATUT, noReviewReason } from "../../tools/exercice.js";
import { formatTime } from "../../tools/formatters.js";

const localiteStore = useLocaliteStore();
const sapeurStore = useSapeurStore();
const exerciceStore = useExerciceStore();
const excuseTypeStore = useExcuseTypeStore();
const exerciceCategorieStore = useExerciceCategorieStore();

const { callback, data } = defineProps({
  callback: {
    type: Function,
    default: () => {},
  },
  data: {
    type: Object,
    default: () => {},
  },
});

const excusesTypes = computed(() => excuseTypeStore.liste);
const sapeur = computed(() => sapeurStore.liste.find((s) => s.id == sapeurStore.active.id));
const localites = computed(() => localiteStore.liste);
const categories = computed(() => exerciceCategorieStore.liste);
const activeSapeurExercice = computed(() => sapeurStore.active.exercices);
const hasPresencePermission = useHasPermission(permissions.EXERCICE.PRESENCE);
const hasValidationPermission = useHasPermission(permissions.EXERCICE.VALIDATION);
const computeExercices = computed(() => {
  return activeSapeurExercice.value
    .map((exercice) => ({
      ...exercice,
      canceled: exercice.statut == EXERCICE_STATUT.ANNULE,
      date: new Date(exercice.date),
      heure: formatTime(exercice.heure),
      categorie: categories.value.find((e) => e.id == exercice.exercice_categorie_id)?.designation,
      localite: localites.value.find((l) => l.id == exercice.localite_id)?.designation,
      amendable: categories.value.find((c) => c.id == exercice.exercice_categorie_id)?.amendable,
    }))
    .sort((a, b) => a.date - b.date);
});

const presences = ref(computeExercices.value.map((e) => ({ ...e.presence, ...e })));

const { closeModal, confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const notify = useNotification();

const canEditAbsence = (exercice) => {
  // Possible de l'éditer si permission de validation ou si pas encore validé
  return (
    exercice.statut > EXERCICE_STATUT.ANNULE &&
    (hasValidationPermission.value ||
      (hasPresencePermission.value && exercice.statut <= EXERCICE_STATUT.A_VALIDER))
  );
};
const canEditPresence = (exercice) => {
  return (
    exercice.statut > EXERCICE_STATUT.ANNULE &&
    ((hasPresencePermission.value && exercice.statut <= EXERCICE_STATUT.A_VALIDER) ||
      (hasValidationPermission.value && exercice.statut <= EXERCICE_STATUT.VALIDE))
  );
};
const savePresence = async (sapeur) => {
  try {
    const presence = await exerciceStore.editPresenceExercice(sapeur?.presence?.id, sapeur);
    // La modale est recréée après une excuse : elle relit les présences du store
    sapeurStore.updateExercicePresence(presence);
    notify.success("Modifications enregistrées");
  } catch (err) {
    notify.alert(err?.message || "Erreur lors de l'enregistrement");
  }
};
const selectPresent = (sapeur) => {
  sapeur.remplace = 0;
  sapeur.absent = 0;
  savePresence(sapeur);
};
const selectAbsent = (sapeur) => {
  sapeur.remplace = 0;
  sapeur.present = 0;
  savePresence(sapeur);
};
const selectRemplace = (sapeur) => {
  sapeur.present = 0;
  sapeur.absent = 0;
  savePresence(sapeur);
};
const detailExcuse = (sapeur) => {
  showModal({
    component: "ModalExcuse",
    data: sapeur,
    callback: async (presence) => {
      if (presence !== null && presence !== undefined) {
        presence.present = 0;
        presence.remplace = 0;
        await savePresence(presence);
      }
      showModal({
        component: "ModalPresenceExercice",
        size: 2,
        callback,
      });
      return Promise.resolve(false);
    },
  });
};
const addExcuse = (sapeur) => {
  showModal({
    component: "ModalExcuse",
    data: sapeur,
    callback: async (presence) => {
      if (presence !== null && presence !== undefined) {
        presence.present = 0;
        presence.absent = 1;
        presence.remplace = 0;
        await savePresence(presence);
      }
      showModal({
        component: "ModalPresenceExercice",
        size: 2,
        callback,
      });
      return Promise.resolve(false);
    },
  });
};
const removeExcuse = async (sapeur) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cette excuse ?",
      "Attention, la suppression d'une excuse est irréversible ! Toutes les données relatives à celle-ci seront supprimées définitivement.",
    )
  ) {
    const { ok, data: presence } = await submit(
      () => exerciceStore.removeExcuse(sapeur?.presence?.exercice_id, sapeur?.presence?.sapeur_id),
      "Erreur lors de la suppression de l'excuse.",
      "Excuse supprimée.",
    );
    if (ok) sapeurStore.updateExercicePresence(presence);
  }

  showModal({
    component: "ModalPresenceExercice",
    size: 2,
    callback,
  });
};
const removePresence = async (presence) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cette présence ?",
      "Le sapeur sera retiré de l'exercice, ainsi que son excuse éventuelle.",
    )
  ) {
    const { ok } = await submit(
      () => ExerciceService.removeSapeurs(presence.exercice_id, { sapeurs: [presence.sapeur_id] }),
      "Erreur lors de la suppression de la présence.",
      "Présence supprimée.",
    );
    if (ok) sapeurStore.removeExercicePresence(presence.presence.id);
  }

  showModal({
    component: "ModalPresenceExercice",
    size: 2,
    callback,
  });
};
const downloadJustificatif = (presence) => {
  ExerciceService.downloadExcuseJustificatif(
    presence.exercice_id,
    presence.sapeur_id,
    exportFileName(["justificatif", sapeur.value?.nom_prenom, presence.date], "pdf"),
  ).catch((err) => notify.alert(err?.message ?? "Erreur lors du chargement du justificatif"));
};
const close = async () => {
  await callback();
  closeModal();
};
</script>

<template>
  <div>
    <div class="modal-header">
      <h5 class="modal-title">Modifier présences de {{ sapeur?.nom_prenom }}</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="close()"></button>
    </div>
    <div class="modal-body table-responsive p-0">
      <table id="sap-fonctions" class="table table-sm">
        <thead>
          <tr>
            <th>Date</th>
            <th>heure</th>
            <th>Catégorie</th>
            <th>Localité</th>
            <th>Désignation</th>
            <th class="text-center">Convoqué</th>
            <th class="text-center">Présent</th>
            <th class="text-center">Absent</th>
            <th class="text-center">Remplacé</th>
            <th class="text-center">Excusé</th>
            <th class="text-center">Statut</th>
            <th class="text-center">Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="presences.length <= 0">
            <td colspan="12">Aucun exercice à afficher</td>
          </tr>
          <tr v-for="e in presences" :key="e.id">
            <td>
              <component :is="e.canceled ? 'del' : 'span'">
                {{ e.date.toLocaleDateString("fr-CH") }}
              </component>
            </td>
            <td>
              <component :is="e.canceled ? 'del' : 'span'">
                {{ e.heure }}
              </component>
            </td>
            <td>
              <component :is="e.canceled ? 'del' : 'span'">
                {{ e.categorie }}
              </component>
            </td>
            <td>
              <component :is="e.canceled ? 'del' : 'span'">
                {{ e.localite }}
              </component>
            </td>
            <td>
              <component :is="e.canceled ? 'del' : 'span'">
                {{ e.designation }}
              </component>
            </td>
            <td>
              <div class="d-flex justify-content-center">
                <base-checkbox
                  v-model="e.convoque"
                  :true-value="1"
                  :false-value="0"
                  aria-label="Convoqué"
                  :disabled="!canEditAbsence(e)"
                  @change="savePresence(e)"
                />
              </div>
            </td>
            <td>
              <div class="d-flex justify-content-center">
                <base-checkbox
                  v-model="e.present"
                  :true-value="1"
                  :false-value="0"
                  aria-label="Présent"
                  :disabled="!canEditPresence(e)"
                  @change="selectPresent(e)"
                />
              </div>
            </td>
            <td>
              <div class="d-flex justify-content-center">
                <base-checkbox
                  v-model="e.absent"
                  :true-value="1"
                  :false-value="0"
                  aria-label="Absent"
                  :disabled="!canEditAbsence(e) || (!canEditPresence(e) && e.present)"
                  @change="selectAbsent(e)"
                />
              </div>
            </td>
            <td>
              <div class="d-flex justify-content-center">
                <base-checkbox
                  v-model="e.remplace"
                  :true-value="1"
                  :false-value="0"
                  aria-label="Remplacé"
                  :disabled="!canEditAbsence(e) || (!canEditPresence(e) && e.present)"
                  @change="selectRemplace(e)"
                />
              </div>
            </td>
            <td>
              <div class="text-center">
                <span
                  v-if="e.excuse_type_id && e.excuse_type_id !== true"
                  class="badge rounded-pill"
                  :class="{
                    'text-bg-danger': e.excuse_statut == -2,
                    'text-bg-warning': e.excuse_statut == -1,
                    'text-bg-secondary': e.excuse_statut == 0,
                    'text-bg-success': e.excuse_statut == 1,
                  }"
                  @click="detailExcuse(e)"
                  >{{ excusesTypes.find((i) => i.id == e.excuse_type_id)?.designation }}</span
                >
                <button
                  v-if="e.justificatif_filename"
                  aria-label="Télécharger le justificatif"
                  type="button"
                  class="btn"
                  @click="downloadJustificatif(e)"
                >
                  <font-awesome-icon :icon="['far', 'file-pdf']" />
                </button>
                <button
                  v-if="!e.excuse_type_id"
                  aria-label="Ajouter une excuse"
                  type="button"
                  class="btn btn-outline-primary border-0"
                  @click="addExcuse(e)"
                >
                  <font-awesome-icon :icon="['fas', 'plus']" />
                </button>
                <button
                  v-else
                  aria-label="Supprimer"
                  type="button"
                  class="btn btn-outline-danger border-0"
                  :disabled="isSubmitting"
                  @click="removeExcuse(e)"
                >
                  <font-awesome-icon :icon="['far', 'trash-alt']" />
                </button>
              </div>
            </td>
            <td class="text-center">
              <span
                v-if="noReviewReason(e, e, e.amendable)"
                class="badge rounded-pill text-bg-info border"
                >{{ noReviewReason(e, e, e.amendable) }}</span
              >
              <span
                v-else-if="!e.present && !e.remplace"
                class="badge rounded-pill"
                :class="{
                  'text-bg-danger': e.excuse_statut == -2,
                  'text-bg-warning': e.excuse_statut == -1,
                  'text-bg-secondary': e.excuse_statut == 0,
                  'text-bg-success': e.excuse_statut == 1,
                }"
                >{{
                  {
                    "-2": "Amendée",
                    "-1": "Refusée",
                    "0": "A traiter",
                    "1": "Acceptée",
                  }[e.excuse_statut.toString()]
                }}</span
              >
            </td>
            <td class="text-nowrap">
              <router-link v-slot="{ navigate }" :to="'/exercices/' + e.exercice_id" custom>
                <button
                  type="button"
                  title="modifier"
                  class="btn btn-outline-primary border-0"
                  @click="
                    () => {
                      closeModal();
                      navigate();
                    }
                  "
                >
                  <font-awesome-icon :icon="['far', 'edit']" />
                </button>
              </router-link>
              <button
                v-if="canEditPresence(e)"
                aria-label="Supprimer la présence"
                title="supprimer"
                type="button"
                class="btn btn-outline-danger border-0"
                :disabled="isSubmitting"
                @click="removePresence(e)"
              >
                <font-awesome-icon :icon="['far', 'trash-alt']" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="close()">Fermer</button>
    </div>
  </div>
</template>
