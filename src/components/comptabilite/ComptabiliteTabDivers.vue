<script setup>
import { computed, ref, watchEffect } from "vue";
import { ecritureTypeLabel, ecritureTypeOptions } from "../../tools/comptabilite.js";
import { useNotification } from "../../composables/useNotification.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useImputationStore } from "../../stores/comptabilite/Imputation.js";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useEcritureCategorieStore } from "../../stores/comptabilite/EcritureCategorie.js";
import { useModalStore } from "../../stores/common/Modal.js";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";

const uniteStore = useUniteStore();
const sapeurStore = useSapeurStore();
const exerciceComptableStore = useExerciceComptableStore();
const imputationStore = useImputationStore();
const compteStore = useCompteStore();
const ecritureCategorieStore = useEcritureCategorieStore();

await exerciceComptableStore.fetchExercicesComptables();

sapeurStore.fetchSapeurs();
uniteStore.fetchUnites();
compteStore.fetchComptes();
ecritureCategorieStore.fetchEcritureCategories();

const activeExerciceComptableId = computed(() => exerciceComptableStore.activeId);

const loading = ref(false);
watchEffect(async () => {
  loading.value = true;
  await imputationStore.fetchEcrituresDivers(activeExerciceComptableId.value);
  loading.value = false;
});

const selectedItem = ref(null);
const selected = (item) => (selectedItem.value = item);

const sapeurs = computed(() => sapeurStore.liste);
const comptes = computed(() => compteStore.liste);
const unites = computed(() => uniteStore.liste);
const categories = computed(() => ecritureCategorieStore.liste);
const ecritures = computed(() => imputationStore.ecritures.divers);
const hasEditPermission = useHasPermission(permissions.COMPTABILITE.MODIFICATION);

const computedData = computed(() => {
  const formatCompte = (compte) => compte?.numero + " " + compte?.designation;
  const formatType = ecritureTypeLabel;

  return ecritures.value?.map((e) => ({
    ...e,
    sapeur: sapeurs.value.find((s) => s.id == e.sapeur_id)?.nom_prenom,
    unite: unites.value.find((u) => u.id == e.type_unite_id)?.unite,
    ecriture_categorie: categories.value.find((c) => c.id == e.ecriture_categorie_id)?.designation,
    compte: formatCompte(comptes.value.find((c) => c.id == e.compte_id)),
    ecritureType: formatType(e.type),
  }));
});
const filteredSapeurs = computed(() => {
  const ids = new Set(ecritures.value?.map((i) => i.sapeur_id));
  return sapeurs.value.filter((t) => ids.has(t.id));
});
const filteredComptes = computed(() => {
  const ids = new Set(ecritures.value?.map((i) => i.compte_id));
  return comptes.value.filter((t) => ids.has(t.id));
});
const filteredCategories = computed(() => {
  const ids = new Set(ecritures.value?.map((i) => i.ecriture_categorie_id));
  return categories.value.filter((t) => ids.has(t.id));
});

const notify = useNotification();
const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const newEcriture = () => {
  showModal({ component: "ModalEcritureDivers", data: {} });
};
const editEcriture = (ecriture) => {
  if (!ecriture.decompte_id) {
    showModal({ component: "ModalEcritureDivers", data: ecriture });
  } else {
    notify.alert("Impossible de modifier une écriture déjà présente dans un décompte");
  }
};
const deleteEcriture = async (ecritureId) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cette écriture ?",
      "Attention, la suppression d'une écriture est irréversible ! Toutes les données de cette écriture seront perdues !",
    )
  ) {
    await submit(
      () => imputationStore.removeEcriture(ecritureId),
      "Erreur, impossible de supprimer cette écriture",
      "Écriture supprimée.",
    );
  }
};
const onRowClass = (dataItem, isSelected) => {
  if (isSelected) {
    return;
  }
  const statutsClass = {
    0: "", //'A saisir',
    1: "", //'En attente de validation',
    2: "", // 'Validé',
    3: "table-success", //'Imputé'
  };
  return statutsClass[dataItem.statut];
};

const fields = [
  { title: "Date", key: "date", type: Date },
  { title: "Designation", key: "designation" },
  { title: "Sapeur", key: "sapeur" },
  { title: "Type", key: "ecritureType" },
  { title: "Compte", key: "compte" },
  { title: "Catégorie", key: "ecriture_categorie" },
  {
    title: "Quantité",
    key: "quantite",
    type: Number,
    titleClass: "text-center",
    columnClass: "text-end",
  },
  { title: "Unité", key: "unite" },
  {
    title: "Tarif",
    key: "tarif",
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
    id="compta-divers"
    v-slot="{ setFilter, filters, filteredData, canReset, reset }"
    :data="computedData"
  >
    <div class="row">
      <div v-if="hasEditPermission" class="col-12 col-sm-6 col-lg-4 col-xl-3">
        <base-card title="Actions" body-class="d-grid gap-1">
          <template #body>
            <button class="btn btn-outline-primary" @click="newEcriture">Nouveau</button>
            <button
              class="btn btn-outline-primary"
              :disabled="!selectedItem"
              @click="editEcriture(selectedItem)"
            >
              Modifier
            </button>
            <button
              class="btn btn-outline-danger"
              :disabled="!selectedItem || isSubmitting"
              @click="deleteEcriture(selectedItem?.id)"
            >
              Supprimer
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
                    base-option="&lt;Type&gt;"
                    aria-label="Type"
                    :options="ecritureTypeOptions"
                    :model-value="filters.type"
                    @update:model-value="(value) => setFilter('type', value)"
                  />
                </div>
                <div class="col-md-4">
                  <base-select
                    class="mb-1"
                    base-option="&lt;Compte&gt;"
                    aria-label="Compte"
                    :options="filteredComptes"
                    :model-value="filters.compte_id"
                    @update:model-value="(value) => setFilter('compte_id', value)"
                  />
                </div>
                <div class="col-md-4">
                  <base-select
                    class="mb-1"
                    base-option="&lt;Catégorie comptable&gt;"
                    aria-label="Catégorie comptable"
                    :options="filteredCategories"
                    :model-value="filters.ecriture_categorie_id"
                    @update:model-value="(value) => setFilter('ecriture_categorie_id', value)"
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
      <div class="col-12">
        <base-card title="Autres">
          <template #body-table>
            <base-table
              :loading="loading"
              :fields="fields"
              :row-class="onRowClass"
              no-data="Aucune écriture à afficher"
              :data="filteredData"
              :selectable="true"
              @selected="selected"
            >
              <template #actions="{ rowData }">
                <button
                  v-if="hasEditPermission"
                  aria-label="Modifier"
                  type="button"
                  class="btn btn-outline-primary border-0"
                  @click="editEcriture(rowData)"
                >
                  <font-awesome-icon :icon="['far', 'edit']" />
                </button>
                <button
                  aria-label="Supprimer"
                  :disabled="isSubmitting"
                  v-if="hasEditPermission"
                  type="button"
                  class="btn btn-outline-danger border-0"
                  @click="deleteEcriture(rowData?.id)"
                >
                  <font-awesome-icon :icon="['far', 'trash-alt']" />
                </button>
              </template>
              <template #foot="{ colspan }">
                <tr>
                  <th :colspan="colspan - 2">Total</th>
                  <th class="text-end">
                    {{
                      filteredData
                        .reduce((acc, e) => acc + parseFloat(e.total), 0.0)
                        ?.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })
                    }}
                    CHF
                  </th>
                  <th></th>
                </tr>
              </template>
            </base-table>
          </template>
        </base-card>
      </div>
    </div>
  </stateful-filter>
</template>
