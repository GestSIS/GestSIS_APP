<script setup>
import { computed, ref, watchEffect } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useExerciceStore } from "../../stores/exercice/Exercice.js";
import { useExerciceCategorieStore } from "../../stores/exercice/ExerciceCategorie.js";
import { useExcuseTypeStore } from "../../stores/exercice/ExcuseType.js";
import { useModalStore } from "../../stores/common/Modal.js";
import ExerciceService from "../../services/ExerciceService";
import SapeurService from "../../services/SapeurService";
import { exportFileName, toLocalIsoDate } from "../../tools/index.js";
import { EXERCICE_STATUT } from "../../tools/exercice.js";
import { formatDateTime } from "../../tools/formatters.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const loading = ref(true);

const activeSapeurId = ref(null);

const form = ref({
  exercice_comptable_id: null,
  sapeurs: [{ sapeur_id: null, quantite: null }],
});
const activeSapeurExercices = ref([]);

const localiteStore = useLocaliteStore();
const sapeurStore = useSapeurStore();
const exerciceComptableStore = useExerciceComptableStore();
const exerciceStore = useExerciceStore();
const exerciceCategorieStore = useExerciceCategorieStore();
const excuseTypeStore = useExcuseTypeStore();

const absences = computed(() => exerciceStore.absences);
const exercices = computed(() => exerciceStore.liste);
const categories = computed(() => exerciceCategorieStore.liste);
// Tous les sapeurs, y compris ceux qui ont quitté le SIS : leurs absences restent à revoir
const sapeurs = computed(() => sapeurStore.liste);
const activeExerciceComptableId = computed(() => exerciceComptableStore.activeId);
const excuseTypes = computed(() => excuseTypeStore.liste);
const localites = computed(() => localiteStore.liste);

const notify = useNotification();
const { isSubmitting, submit } = useSubmit();

const today = toLocalIsoDate();
// Raison affichée à la place du statut quand il n'y a rien à revoir
const statutInfo = (e, categorie) => {
  if (e.statut == EXERCICE_STATUT.ANNULE) return "Annulé";
  if (e.date > today) return "À venir";
  if (!e.presence || e.presence.present || e.presence.remplace) return null;
  if (!e.presence.convoque) return "Non convoqué";
  if (!categorie?.amendable) return "Non amendable";
  return null;
};
const computedData = computed(() => {
  const absenceIds = new Set(computedAbsences.value.map((a) => a.id));
  return activeSapeurExercices.value
    ?.map((e) => {
      const categorie = categories.value.find((c) => c.id == e.exercice_categorie_id);
      return {
        ...e.presence,
        ...e,
        presence_id: e.presence?.id,
        reviewable: absenceIds.has(e.presence?.id),
        statut_info: statutInfo(e, categorie),
        excuse: excuseTypes.value.find((t) => t.id == e.excuse_type_id)?.designation,
        localite: localites.value.find((l) => l.id == e.localite_id)?.designation,
        categorie: categorie?.designation,
      };
    })
    ?.sort((e1, e2) => e1.date?.localeCompare(e2.date));
});
const activeSapeur = computed(() => sapeurs.value.find((s) => s.id == form.value?.sapeur_id));
const activeExercice = computed(() => {
  return exercices.value.find((e) => e.id == form.value?.exercice_id);
});
const computedAbsences = computed(() => {
  return absences.value
    .map((a) => ({
      ...a,
      nom_prenom: sapeurs.value.find((s) => s.id == a.sapeur_id)?.nom_prenom,
      exercice_date: exercices.value.find((e) => e.id == a.exercice_id)?.date,
    }))
    .sort(
      (a, b) =>
        a?.nom_prenom?.localeCompare(b?.nom_prenom) ||
        a?.exercice_date?.localeCompare(b?.exercice_date),
    );
});

const { closeModal } = useModalStore();

if (data?.id) {
  form.value = computedAbsences.value.find((a) => a.id == data.id);
} else if (!computedAbsences.value.length) {
  closeModal();
  notify.warning("Attention, aucune absence à traiter");
} else {
  form.value = computedAbsences.value[0];
}
activeSapeurId.value = form.value.sapeur_id;

watchEffect(async () => {
  loading.value = true;
  try {
    const res = await SapeurService.getExercices(
      activeSapeurId.value,
      activeExerciceComptableId.value,
    );
    activeSapeurExercices.value = res;
    loading.value = false;
  } catch {
    notify.alert("Une erreur a eu lieu durant la récupération des exercices du sapeur");
  }
});

const review = async (state) => {
  const previous = form.value.excuse_statut;
  form.value.excuse_statut = state;
  const { ok, data: res } = await submit(
    () => exerciceStore.editPresenceExercice(form.value?.id, form.value),
    "Erreur lors de l'enregistrement",
    "Modifications enregistrées",
  );
  if (!ok) {
    // Rien n'a été enregistré : le bouton actif revient au statut précédent.
    form.value.excuse_statut = previous;
    return;
  }
  activeSapeurExercices.value = activeSapeurExercices.value.map((e) =>
    e.presence?.id === res.id ? { ...e, presence: res } : e,
  );
};
const nextAbsence = () => {
  // Switch to next absence
  const activeIndex = computedAbsences.value.findIndex((a) => a.id == form.value?.id);
  if (computedAbsences.value.length - 1 > activeIndex) {
    form.value = { ...computedAbsences.value[activeIndex + 1] };
  } else {
    // TODO: Loop sur les excuses non-traitées ??
  }

  if (activeSapeurId.value != form.value.sapeur_id) {
    activeSapeurId.value = form.value.sapeur_id;
  }
};
const previousAbsence = () => {
  // Switch to next absence
  const activeIndex = computedAbsences.value.findIndex((a) => a.id == form.value?.id);
  if (activeIndex > 0) {
    form.value = { ...computedAbsences.value[activeIndex - 1] };
  } else {
    // TODO: Loop sur les excuses non-traitées ??
  }

  if (activeSapeurId.value != form.value.sapeur_id) {
    activeSapeurId.value = form.value.sapeur_id;
  }
};
const selectAbsence = (row) => {
  const absence = computedAbsences.value.find((a) => a.id == row?.presence_id);
  if (absence) {
    form.value = { ...absence };
  }
};
const downloadJustificatif = (exercice) => {
  const sapeur = sapeurStore.liste.find((s) => s.id == exercice.sapeur_id);
  const date = exercices.value.find((e) => e.id == exercice.exercice_id)?.date;
  ExerciceService.downloadExcuseJustificatif(
    exercice.exercice_id,
    exercice.sapeur_id,
    exportFileName(["justificatif", sapeur?.nom_prenom, date], "pdf"),
  ).catch((err) => notify.alert(err?.message ?? "Erreur lors du chargement du justificatif"));
};
const rowClass = (rowData) => {
  if (rowData.id == form.value.exercice_id) return "table-primary";
  return [
    rowData.reviewable ? "" : "not-reviewable",
    rowData.statut == EXERCICE_STATUT.ANNULE ? "text-decoration-line-through text-muted" : "",
  ];
};

const fields = [
  { title: "Date", key: "date", type: Date },
  { title: "Categorie", key: "categorie" },
  { title: "Exercice", key: "designation" },
  { title: "Localité", key: "localite" },
  { title: "Convoqué", type: Boolean, key: "convoque" },
  { title: "Présent", type: Boolean, key: "present" },
  { title: "Absent", type: Boolean, key: "absent" },
  { title: "Remplacé", type: Boolean, key: "remplace" },
  { title: "Excuse", slot: "excuse", key: "excuse_statut" },
  { title: "Statut", slot: "statut", key: "excuse_statut" },
];
</script>

<template>
  <div>
    <div class="modal-header">
      <h5 class="modal-title">Revue absence</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <h4 class="mb-3">{{ activeSapeur?.nom_prenom }}</h4>
      <div class="row">
        <div class="col-3">
          <div class="row">
            <div class="col-6">
              <base-input
                label="Date"
                :model-value="activeExercice?.date"
                type="date"
                disabled
                class="mb-3"
              />
            </div>
            <div class="col-6">
              <base-select
                :model-value="activeExercice?.exercice_categorie_id"
                class="mb-3"
                :options="categories"
                label="Catégorie"
                disabled
              />
            </div>
          </div>
          <base-input
            label="Désignation"
            :model-value="activeExercice?.designation"
            disabled
            class="mb-3"
          />
          <base-select
            v-model="form.excuse_type_id"
            class="mb-3"
            :options="excuseTypes"
            base-option="<Non excusé>"
            :base-value="null"
            label="Excuse type"
            disabled
          />
          <div class="mb-3">
            <label>Raison <em>(optionnel)</em></label>
            <!-- Lecture seule : texte affiché en entier, retours à la ligne compris -->
            <div class="form-control form-control-sm bg-body-secondary text-break remarque">
              {{ form.remarque || "\u00a0" }}
            </div>
          </div>
          <div class="mb-3">
            <label class="me-2">Justificatif :</label>
            <button
              v-if="form.justificatif_filename"
              type="button"
              class="btn btn-outline-primary"
              @click="downloadJustificatif(form)"
            >
              Justificatif
              <font-awesome-icon :icon="['far', 'file-pdf']" />
            </button>
            <span v-else class="badge text-bg-secondary">Aucun</span>
          </div>
          <p v-if="form.date_excuse" class="text-muted small">
            Excuse saisie le {{ formatDateTime(form.date_excuse) }}
          </p>

          <base-textarea
            v-model="form.justification"
            rows="3"
            placeholder="Raison de l'acceptation ou du refus de l'excuse"
            class="mb-3"
          >
            <template #label>Justification <em>(optionnel)</em></template>
          </base-textarea>
          <div class="btn-group btn-group-sm mb-3" role="group" aria-label="Small button group">
            <button
              type="button"
              class="btn"
              :class="'btn-' + (form.excuse_statut == -2 ? '' : 'outline-') + 'danger'"
              :disabled="
                isSubmitting ||
                !categories.find((c) => c.id == activeExercice?.exercice_categorie_id)?.amendable
              "
              @click="review(-2)"
            >
              Amendé
            </button>
            <button
              type="button"
              class="btn"
              :class="'btn-' + (form.excuse_statut == -1 ? '' : 'outline-') + 'warning'"
              :disabled="isSubmitting"
              @click="review(-1)"
            >
              Refusé
            </button>
            <button
              type="button"
              class="btn"
              :class="'btn-' + (form.excuse_statut == 0 ? '' : 'outline-') + 'primary'"
              :disabled="isSubmitting"
              @click="review(0)"
            >
              A traiter
            </button>
            <button
              type="button"
              class="btn"
              :class="'btn-' + (form.excuse_statut == 1 ? '' : 'outline-') + 'success'"
              :disabled="isSubmitting"
              @click="review(1)"
            >
              Accepté
            </button>
          </div>
        </div>
        <div class="col-9 overflow-y-auto review-table-scroll">
          <base-table
            ref="table"
            :loading="loading"
            :fields="fields"
            :data="computedData"
            selectable
            row-selected-class=""
            :row-class="rowClass"
            class="review-table"
            no-data="Aucun exercice pour ce sapeur"
            @selected="selectAbsence"
          >
            <template #excuse="{ value, rowData }">
              <div class="text-center">
                <span
                  v-if="rowData.excuse_type_id && rowData.excuse_type_id !== true"
                  class="badge rounded-pill"
                  :class="{
                    'text-bg-danger': value == -2,
                    'text-bg-warning': value == -1,
                    'text-bg-secondary': value == 0,
                    'text-bg-success': value == 1,
                  }"
                  >{{ excuseTypes.find((e) => e.id == rowData?.excuse_type_id)?.designation }}</span
                >
                <button
                  v-if="rowData.justificatif_filename != ''"
                  aria-label="Télécharger le justificatif"
                  type="button"
                  class="btn"
                  @click.stop="downloadJustificatif(rowData)"
                >
                  <font-awesome-icon :icon="['far', 'file-pdf']" />
                </button>
              </div>
            </template>
            <template #statut="{ value, rowData }">
              <div class="text-center">
                <span
                  v-if="!rowData.reviewable && rowData.statut_info"
                  class="badge rounded-pill text-bg-info border"
                  >{{ rowData.statut_info }}</span
                >
                <span
                  v-else-if="rowData.reviewable"
                  class="badge rounded-pill"
                  :class="{
                    'text-bg-danger': value == -2,
                    'text-bg-warning': value == -1,
                    'text-bg-secondary': value == 0,
                    'text-bg-success': value == 1,
                  }"
                  >{{
                    {
                      "-2": "Amendée",
                      "-1": "Refusée",
                      "0": "A traiter",
                      "1": "Acceptée",
                    }[value.toString()]
                  }}</span
                >
              </div>
            </template>
            <template #foot>
              <tr class="sticky-bottom">
                <th colspan="4">Total</th>
                <th class="text-center">
                  {{ computedData.reduce((acc, e) => acc + (e.convoque ? 1 : 0), 0) }}
                </th>
                <th class="text-center">
                  {{ computedData.reduce((acc, e) => acc + (e.present ? 1 : 0), 0) }}
                </th>
                <th class="text-center">
                  {{ computedData.reduce((acc, e) => acc + (e.absent ? 1 : 0), 0) }}
                </th>
                <th class="text-center">
                  {{ computedData.reduce((acc, e) => acc + (e.remplace ? 1 : 0), 0) }}
                </th>
                <th class="text-center">
                  {{ computedData.reduce((acc, e) => acc + (e.excuse_type_id ? 1 : 0), 0) }}
                </th>
                <th class="text-center">
                  {{ computedData.reduce((acc, e) => acc + (e.excuse_statut == -2 ? 1 : 0), 0) }}
                </th>
              </tr>
            </template>
          </base-table>
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button
        type="button"
        class="btn btn-outline-primary"
        :disabled="!computedAbsences || computedAbsences[0]?.id == form?.id"
        @click="previousAbsence()"
      >
        Précédent
      </button>
      <button
        type="button"
        class="btn btn-outline-primary"
        :disabled="
          !computedAbsences || computedAbsences[computedAbsences.length - 1]?.id == form?.id
        "
        @click="nextAbsence()"
      >
        Suivant
      </button>
      <button type="button" class="btn btn-outline-secondary" @click="closeModal()">Fermer</button>
    </div>
  </div>
</template>

<style scoped>
/* Lignes sans absence à revoir : pas de curseur main, le clic ne fait rien */
.review-table :deep(tr.not-reviewable) {
  cursor: default;
}

.remarque {
  white-space: pre-line;
}

/* Seul le tableau défile, le formulaire de gauche reste en place */
.review-table-scroll {
  max-height: calc(100vh - 14rem);
}

/* L'en-tête est rendu par base-table : pas de classe sticky-top possible */
.review-table :deep(thead) {
  position: sticky;
  top: 0;
  z-index: 1;
}
</style>
