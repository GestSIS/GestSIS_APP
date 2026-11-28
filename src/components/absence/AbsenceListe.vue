<script setup>
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import permissions from "../../composables/permissions.js";
import { computed, ref, watchEffect } from "vue";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useAbsenceStore } from "../../stores/absence/Absence.js";
import { useSubmit } from "../../composables/useSubmit.js";

const localiteStore = useLocaliteStore();
const sapeurStore = useSapeurStore();
const exerciceComptableStore = useExerciceComptableStore();
const absenceStore = useAbsenceStore();

await exerciceComptableStore.fetchExercicesComptables();

const loadSapeurs = sapeurStore.fetchSapeurs();
const loadLocalites = localiteStore.fetchLocalites();
const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await absenceStore.fetchAbsences(exerciceComptableStore.activeId);
  loading.value = false;
});
await Promise.all([loadSapeurs, loadLocalites]);

const sapeurs = computed(() => sapeurStore.liste);
const absences = computed(() =>
  absenceStore.liste.slice().sort((a, b) => (a.debut ?? "").localeCompare(b.debut ?? "")),
);
const hasEditPermission = useHasPermission(permissions.ABSENCE.MODIFICATION);

const computedData = computed(() => {
  return absences.value.map((a) => ({
    ...a,
    nom_prenom: sapeurs.value.find((s) => s.id === a.sapeur_id)?.nom_prenom,
  }));
});

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const addAbsence = () => showModal({ component: "ModalAbsence" });

const modifierAbsence = (absence) => showModal({ component: "ModalAbsence", data: absence });

const removeAbsence = async (id) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cette absence ?",
      "Attention, la suppression d'un absence est irréversible ! Toutes les données de cette absence seront perdues !",
    )
  ) {
    await submit(
      () => absenceStore.removeAbsence(id),
      "Erreur lors de la suppression de l'absence.",
      "Absence supprimée.",
    );
  }
};

const onRowClass = (dataItem, isSelected) => {
  if (dataItem.statut == 0) {
    return "fg-danger";
  }
  if (isSelected) {
    return "";
  }

  const statutsClass = {
    0: "", //'Annulé',
    1: "", //'A saisir',
    2: "", //'Saisie',
    3: "", //'Validé',
    4: "theme-success", //'Imputée'
  };
  return statutsClass[dataItem.statut];
};

const fields = [
  { title: "Sapeur", key: "nom_prenom" },
  { title: "Départ", key: "debut", type: Date },
  { title: "Retour", key: "fin", type: Date },
  {
    title: "Actions",
    slot: "actions",
    titleClass: "align-middle text-center",
    columnClass: "align-middle text-center",
  },
];
</script>

<template>
  <stateful-filter id="absences" v-slot="{ filteredData }" :data="computedData">
    <div class="row">
      <div class="md:col-3">
        <base-card title="Actions" body-class="d-grid gap-3">
          <template #body>
            <button v-if="hasEditPermission" class="btn-outline theme-primary" @click="addAbsence">
              Ajouter une absence
            </button>
          </template>
        </base-card>
      </div>
      <!-- <div class="md:col-6">
        <div class="card mb-3">
          <div class="card-header d-flex justify-content-between">
            <h5>Filtres</h5>
          </div>
          <div class="card-body">
            <div class="row">
              <div class="col-6">// TODO: Affichage par</div>
              <div class="col-6">// TODO: Mois à afficher</div>
            </div>
          </div>
        </div>
      </div> -->
    </div>
    <div class="row">
      <div class="md:col-12">
        <base-card>
          <template #body-table>
            <base-table
              ref="basetable_absences"
              :loading="loading"
              :selectable="true"
              :fields="fields"
              no-data="Aucune absence"
              :data="filteredData"
              :row-class="onRowClass"
            >
              <template #actions="{ rowData }">
                <button
                  v-if="hasEditPermission"
                  title="modifier"
                  class="btn-sm btn-outline theme-primary border-0"
                  @click="modifierAbsence(rowData)"
                >
                  <font-awesome-icon :icon="['far', 'edit']" />
                </button>
                <button
                  :disabled="isSubmitting"
                  v-if="hasEditPermission"
                  title="supprimer"
                  class="btn-sm btn-outline theme-danger border-0"
                  @click="removeAbsence(rowData.id)"
                >
                  <font-awesome-icon :icon="['far', 'trash-alt']" />
                </button>
              </template>
            </base-table>
          </template>
        </base-card>
      </div>
    </div>
  </stateful-filter>
</template>
