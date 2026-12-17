<script setup>
import { computed } from "vue";
import permissions from "../../composables/permissions.js";
import { useDownload } from "../../composables/useDownload.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import InterventionFacturationService from "../../services/facturation/InterventionFacturationService.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useInterventionFacturationStore } from "../../stores/facturation/InterventionFacturation.js";
import { TARIF_SECTION, prixParUnite } from "../../tools/facturation.js";
import { indexedData } from "../../tools/index.js";

const { preparation } = defineProps({
  preparation: { type: Object, required: true },
});

const facturationStore = useInterventionFacturationStore();
const uniteStore = useUniteStore();
const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);

const computedData = computed(() => {
  const unites = indexedData(uniteStore.liste);
  // L'API donne une ligne par position, dans le même ordre
  const lignes = facturationStore.lignes.filter((l) => l.section === TARIF_SECTION.DIVERS);

  return preparation.positions.flatMap((p, index) => {
    const position = {
      ...p,
      isTitre: false,
      quantiteUnite: p.information
        ? ""
        : `${Number(p.quantite)} ${unites[p.type_unite_id]?.abreviation ?? ""}`,
      prixUnite: p.information ? "" : prixParUnite(p.prix, unites[p.type_unite_id]),
      montant: p.information ? null : lignes[index]?.total,
    };
    // Les positions qui se suivent avec le même titre sont regroupées, comme sur la facture
    const isNouveauTitre = p.titre && p.titre !== preparation.positions[index - 1]?.titre;
    return isNouveauTitre
      ? [{ id: `titre-${p.id}`, isTitre: true, designation: p.titre }, position]
      : [position];
  });
});

const fields = [
  { title: "Désignation", slot: "designation" },
  { title: "Justificatif", slot: "justificatif" },
  {
    title: "Quantité",
    key: "quantiteUnite",
    titleClass: "text-end",
    columnClass: "text-end text-nowrap",
  },
  { title: "Prix", key: "prixUnite", titleClass: "text-end", columnClass: "text-end text-nowrap" },
  {
    title: "Montant",
    key: "montant",
    type: Number,
    titleClass: "text-end",
    columnClass: "text-end",
  },
  ...(hasEditPermission.value
    ? [{ title: "Actions", slot: "actions", columnClass: "text-nowrap" }]
    : []),
];

const { showModal, confirm } = useModalStore();
const { download } = useDownload();
const { isSubmitting, submit } = useSubmit();

const add = () =>
  showModal({
    component: "ModalFacturationPosition",
    size: 1,
    data: { tarifGrilleId: preparation.tarif_grille_id },
  });
const update = (position) =>
  showModal({
    component: "ModalFacturationPosition",
    size: 1,
    data: {
      tarifGrilleId: preparation.tarif_grille_id,
      position: preparation.positions.find((p) => p.id === position.id),
    },
  });
const remove = async (position) => {
  const nom = [position.titre, position.designation].filter(Boolean).join(", ");
  if (
    await confirm(
      `Voulez-vous vraiment supprimer la position « ${nom} » ?`,
      "Attention, la suppression d'une position et de son justificatif est irréversible !",
    )
  ) {
    await submit(
      () => facturationStore.removePosition(position.id),
      "Erreur lors de la suppression",
      "Position supprimée.",
    );
  }
};
const downloadJustificatif = (position) =>
  download(
    () =>
      InterventionFacturationService.downloadJustificatif(
        facturationStore.interventionId,
        position.id,
        position.justificatif_filename,
      ),
    "Erreur lors du téléchargement du justificatif",
  );
</script>

<template>
  <base-card title="Autres positions">
    <template v-if="hasEditPermission" #header>
      <button type="button" class="btn btn-primary" @click="add">Ajouter une position</button>
    </template>
    <template #body-table>
      <base-table
        :data="computedData"
        :fields="fields"
        :sortable="false"
        :row-class="(row) => (row.isTitre ? 'table-light' : '')"
        hide-download
        no-data="Aucune autre position"
      >
        <template #designation="{ rowData }">
          <strong v-if="rowData.isTitre">{{ rowData.designation }}</strong>
          <div v-else :class="{ 'ps-3': rowData.titre }">
            {{ rowData.designation }}
            <div class="small text-body-secondary complement">{{ rowData.complement }}</div>
          </div>
        </template>
        <template #justificatif="{ rowData }">
          <button
            v-if="rowData.justificatif_filename"
            type="button"
            class="btn btn-sm btn-link p-0 text-start"
            @click="downloadJustificatif(rowData)"
          >
            {{ rowData.justificatif_filename }}
          </button>
        </template>
        <template #actions="{ rowData }">
          <template v-if="!rowData.isTitre">
            <button
              aria-label="Modifier"
              type="button"
              class="btn btn-outline-primary border-0"
              @click="update(rowData)"
            >
              <font-awesome-icon :icon="['far', 'edit']" />
            </button>
            <button
              aria-label="Supprimer"
              :disabled="isSubmitting"
              type="button"
              class="btn btn-outline-danger border-0"
              @click="remove(rowData)"
            >
              <font-awesome-icon :icon="['far', 'trash-alt']" />
            </button>
          </template>
        </template>
      </base-table>
    </template>
  </base-card>
</template>

<style scoped>
.complement {
  white-space: pre-line;
}
</style>
