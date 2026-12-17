<script setup>
import { computed } from "vue";
import BoutonsOrdre from "./BoutonsOrdre.vue";
import { useTarifGrilleStore } from "../../stores/facturation/TarifGrille.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { tarifSections } from "../../tools/facturation.js";
import { formatNumber } from "../../tools/formatters.js";
import { indexedData } from "../../tools/index.js";

const { grille } = defineProps({
  grille: { type: Object, required: true },
});

const tarifGrilleStore = useTarifGrilleStore();
const uniteStore = useUniteStore();

// Un groupe par section, dans l'ordre choisi
const computedData = computed(() => {
  const unites = indexedData(uniteStore.liste);

  return tarifSections
    .map((section) => ({
      key: section.id,
      label: section.designation,
      data: grille.tarifs
        .filter((t) => t.section === section.id)
        .sort((a, b) => a.tri - b.tri)
        .map((t, index, tarifs) => ({
          ...t,
          triPrecedent: tarifs[index - 1]?.tri,
          triSuivant: tarifs[index + 1]?.tri,
          prix: t.composantes.map((c) => ({
            id: c.id,
            libelle: section.avecLibelle ? c.designation : "",
            montant: `${formatNumber(c.prix)} CHF / ${unites[c.type_unite_id]?.unite}`,
          })),
        })),
    }))
    .filter((groupe) => groupe.data.length > 0);
});

const fields = [
  { title: "Désignation", key: "designation" },
  { title: "Prix", slot: "prix" },
  { title: "Actif", key: "actif", type: Boolean },
  { title: "Actions", slot: "actions" },
];

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const add = () =>
  showModal({ component: "ModalTarif", size: 1, data: { tarif_grille_id: grille.id } });
const update = ({ id, tarif_grille_id, section, designation, actif, composantes }) =>
  showModal({
    component: "ModalTarif",
    size: 1,
    data: { id, tarif_grille_id, section, designation, actif, composantes },
  });
const move = (tarif, tri) =>
  submit(
    () => tarifGrilleStore.moveTarif(grille.id, tarif.id, tri),
    "Erreur lors du déplacement du tarif",
  );
const remove = async (tarif) => {
  if (
    await confirm(
      `Voulez-vous vraiment supprimer le tarif « ${tarif.designation} » ?`,
      "Attention, la suppression d'un tarif est irréversible !",
    )
  ) {
    await submit(
      () => tarifGrilleStore.removeTarif(grille.id, tarif.id),
      "Erreur lors de la suppression",
      "Tarif supprimé.",
    );
  }
};
</script>

<template>
  <base-card :title="`Tarifs : ${grille.designation}`">
    <template #header>
      <button type="button" class="btn btn-primary" @click="add">Ajouter un tarif</button>
    </template>
    <template #body-table>
      <base-table
        :grouped-data="computedData"
        :fields="fields"
        :sortable="false"
        hide-download
        no-data="Aucun tarif dans cette grille"
      >
        <template #prix="{ rowData }">
          <div v-for="p in rowData.prix" :key="p.id">
            {{ p.montant }}
            <span class="text-body-secondary">{{ p.libelle }}</span>
          </div>
        </template>
        <template #actions="{ rowData }">
          <boutons-ordre
            :tri-precedent="rowData.triPrecedent"
            :tri-suivant="rowData.triSuivant"
            :disabled="isSubmitting"
            @move="(tri) => move(rowData, tri)"
          />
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
      </base-table>
    </template>
  </base-card>
</template>
