<script setup>
import { computed, ref, watchEffect } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useExerciceStore } from "../../stores/exercice/Exercice.js";
import { useExcuseTypeStore } from "../../stores/exercice/ExcuseType.js";
import { useExerciceCategorieStore } from "../../stores/exercice/ExerciceCategorie.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useExcuseParamStore } from "../../stores/exercice/ExcuseParam.js";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { indexedData } from "../../tools/index.js";

const sapeurStore = useSapeurStore();
const exerciceComptableStore = useExerciceComptableStore();
const localiteStore = useLocaliteStore();
const exerciceStore = useExerciceStore();
const excuseTypeStore = useExcuseTypeStore();
const exerciceCategorieStore = useExerciceCategorieStore();
const excuseParamStore = useExcuseParamStore();
excuseParamStore.fetchParams();
excuseTypeStore.fetchExcuseTypes();

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await Promise.all([
    exerciceStore.fetchExercices(exerciceComptableStore.activeId),
    exerciceStore.fetchExerciceAbsences(exerciceComptableStore.activeId),
  ]);
  loading.value = false;
});

const selectedId = ref(null);
const selectExercice = (row) => (selectedId.value = row?.id);

const excuseParam = computed(() => excuseParamStore.params);
const sapeurs = computed(() => sapeurStore.liste);
const absences = computed(() => exerciceStore.absences);
const exercices = computed(() =>
  exerciceStore.liste.slice().sort((a, b) => a.date?.localeCompare(b.date)),
);
const categories = computed(() => exerciceCategorieStore.liste);
const localites = computed(() =>
  localiteStore.liste.slice().sort((a, b) => a.designation?.localeCompare(b.designation)),
);
const hasPresencePermission = useHasPermission(permissions.EXERCICE.PRESENCE);
const hasValidationPermission = useHasPermission(permissions.EXERCICE.VALIDATION);

const computedData = computed(() => {
  const exercicesParId = indexedData(exercices.value);
  return absences.value
    .filter((a) => exercicesParId[a.exercice_id])
    .map((a) => ({
      ...a,
      sapeur: sapeurs.value.find((s) => s.id == a.sapeur_id)?.nom_prenom,
      ...exercicesParId[a.exercice_id],
      id: a.id,
    }))
    .map((e) => ({
      ...e,
      categorie: categories.value.find((c) => c.id == e.exercice_categorie_id)?.designation,
      localite: localites.value.find((l) => l.id == e.localite_id)?.designation,
    }));
});
const filteredExercicesCategories = computed(() => {
  const ids = new Set(exercices.value.map((i) => parseInt(i.exercice_categorie_id)));
  return categories.value.filter((t) => ids.has(t.id));
});
const filteredLocalites = computed(() => {
  const ids = new Set(exercices.value.map((i) => parseInt(i.localite_id)));
  return localites.value.filter((t) => ids.has(t.id));
});

const { showModal } = useModalStore();

const review = () => showModal({ component: "ModalReviewAbsence", size: 3 });
const reviewAbsence = (absence) =>
  showModal({
    component: "ModalReviewAbsence",
    size: 3,
    data: absence,
  });

const onRowClass = (dataItem) => {
  if (dataItem?.excuse_statut === -2) {
    return "text-danger";
  }
  const statutsClass = {
    "-1": "text-warning", //'Annulé',
    0: "", //'A saisir',
    1: "text-success", //'Saisie',
  };
  return statutsClass[dataItem.excuse_statut];
};

const absenceStatuts = [
  { id: -2, designation: "Amendé" },
  { id: -1, designation: "Refusé" },
  { id: 0, designation: "A traiter" },
  { id: 1, designation: "Accepté" },
];
const fieldsBase = [
  { title: "Date", key: "date", type: Date },
  { title: "Sapeur", key: "sapeur" },
  { title: "Categorie", key: "categorie" },
  {
    title: "Heure",
    key: "heure",
    type: "time",
  },
  { title: "Localité", key: "localite" },
  { title: "Designation", key: "designation" },
  {
    title: "Statut",
    key: "excuse_statut",
    slot: "statut",
    formatter(value, rowData) {
      const statuts = {
        "-2": "Amendée",
        "-1": "Refusée",
        0: "Excusé, à traiter",
        1: "Acceptée",
      };
      if (rowData.excuse_type_id) {
        return statuts[value];
      }

      var dateParts = rowData.date.split("-");
      const d = new Date(dateParts[0], dateParts[1] - 1, dateParts[2].substr(0, 2));

      d.setDate(d.getDate() + (excuseParam.value?.delai_excuse ?? 0));
      const diffDays = Math.ceil(Math.abs(new Date() - d) / (1000 * 60 * 60 * 24));

      if (d < new Date()) {
        return "Non excusé, à traiter";
      } else {
        return "Non excusé (" + diffDays + " jours restants)";
      }
    },
  },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <stateful-filter
    id="absences"
    v-slot="{ setFilter, filters, filteredData, canReset, reset }"
    :data="computedData"
  >
    <div class="row">
      <div class="col-md-3">
        <base-card title="Actions" body-class="d-grid gap-2">
          <template #body>
            <button
              v-if="hasPresencePermission || hasValidationPermission"
              class="btn btn-outline-primary"
              :disabled="!computedData.length"
              @click="review"
            >
              Examiner les excuses non traitées
            </button>
          </template>
        </base-card>
      </div>
      <div class="col-md-9">
        <search aria-label="Filtres">
          <base-card title="Filtres">
            <template #body>
              <div class="row">
                <div class="col-md-4">
                  <base-select
                    :options="absenceStatuts"
                    base-option="<Statut>"
                    aria-label="Statut"
                    :model-value="filters.excuse_statut"
                    @update:model-value="(value) => setFilter('excuse_statut', value)"
                  />
                </div>
                <div class="col-md-4">
                  <base-select
                    :options="filteredLocalites"
                    base-option="<Localité>"
                    aria-label="Localité"
                    :model-value="filters.localite_id"
                    @update:model-value="(value) => setFilter('localite_id', value)"
                  />
                </div>
                <div class="col-md-4">
                  <base-select
                    :options="filteredExercicesCategories"
                    base-option="<Catégorie>"
                    aria-label="Catégorie"
                    :model-value="filters.exercice_categorie_id"
                    @update:model-value="(value) => setFilter('exercice_categorie_id', value)"
                  />
                </div>
                <div v-if="canReset" class="col-md-4 mt-1">
                  <button class="btn btn-sm btn-warning w-100" @click="reset">Réinitialiser</button>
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
              :selectable="true"
              :fields="fieldsBase"
              no-data="Aucune absence à afficher"
              :data="filteredData"
              :row-class="onRowClass"
              @selected="selectExercice"
            >
              <template #statut="{ rowData, formatter }">
                <span
                  class="badge rounded-pill"
                  :class="{
                    'text-bg-danger': rowData.excuse_statut == -2,
                    'text-bg-warning': rowData.excuse_statut == -1,
                    'text-bg-secondary': rowData.excuse_statut == 0,
                    'text-bg-success': rowData.excuse_statut == 1,
                  }"
                  >{{ formatter(rowData.excuse_statut, rowData) }}</span
                >
              </template>
              <template #actions="{ rowData }">
                <button
                  v-if="hasValidationPermission"
                  :title="rowData.excuse_statut == 0 ? 'Examen' : 'Réexaminer'"
                  class="btn border-0"
                  :class="rowData.excuse_statut == 0 ? 'btn-outline-success' : 'btn-outline'"
                  @click="reviewAbsence(rowData)"
                >
                  <font-awesome-icon :icon="['far', 'eye']" />
                </button>
              </template>
            </base-table>
          </template>
        </base-card>
      </div>
    </div>
  </stateful-filter>
</template>
