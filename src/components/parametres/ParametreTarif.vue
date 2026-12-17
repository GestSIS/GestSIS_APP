<script setup>
import { computed } from "vue";
import TarifGrilleTarifs from "./TarifGrilleTarifs.vue";
import { useFacturationParamStore } from "../../stores/facturation/FacturationParam.js";
import { useTarifGrilleStore } from "../../stores/facturation/TarifGrille.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { grilleId } = defineProps({
  // Grille choisie dans l'URL ; sans choix, la grille par défaut
  grilleId: { type: Number, default: null },
});

const facturationParamStore = useFacturationParamStore();
const tarifGrilleStore = useTarifGrilleStore();

const computedData = computed(() => {
  const defaultId = facturationParamStore.params?.tarif_grille_id;
  const grilles = tarifGrilleStore.liste.map((g) => ({
    ...g,
    nbTarifs: g.tarifs.length,
    parDefaut: g.id === defaultId,
  }));

  return {
    grilles,
    selected: grilles.find((g) => g.id === grilleId) ?? grilles.find((g) => g.parDefaut),
  };
});

const fields = [
  { title: "Désignation", key: "designation", slot: "designation" },
  { title: "Tarifs", key: "nbTarifs" },
  { title: "Par défaut", key: "parDefaut", type: Boolean },
  { title: "Active", key: "actif", type: Boolean },
  { title: "Actions", slot: "actions" },
];
const rowClass = (grille) => (grille.id === computedData.value.selected?.id ? "table-primary" : "");

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const add = () => showModal({ component: "ModalTarifGrille", data: {} });
const update = ({ id, designation, actif }) =>
  showModal({ component: "ModalTarifGrille", data: { id, designation, actif } });
const duplicate = ({ id, designation }) =>
  showModal({ component: "ModalDupliquerTarifGrille", data: { id, designation } });
const remove = async (grille) => {
  if (
    await confirm(
      `Voulez-vous vraiment supprimer la grille « ${grille.designation} » ?`,
      "Attention, la suppression d'une grille et de ses tarifs est irréversible !",
    )
  ) {
    await submit(
      () => tarifGrilleStore.removeGrille(grille.id),
      "Erreur lors de la suppression",
      "Grille supprimée.",
    );
  }
};
</script>

<template>
  <base-card title="Grilles de tarifs">
    <template #header>
      <button type="button" class="btn btn-primary" @click="add">Ajouter une grille</button>
    </template>
    <template #body-table>
      <base-table
        :data="computedData.grilles"
        :fields="fields"
        :row-class="rowClass"
        hide-download
        no-data="Aucune grille de tarifs"
      >
        <template #designation="{ rowData }">
          <router-link :to="{ name: 'param-facturation-tarif', params: { grilleId: rowData.id } }">
            {{ rowData.designation }}
          </router-link>
        </template>
        <template #actions="{ rowData }">
          <button
            aria-label="Modifier"
            type="button"
            class="btn btn-outline-primary border-0"
            @click="update(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
          <button
            aria-label="Dupliquer"
            type="button"
            class="btn btn-outline-primary border-0"
            @click="duplicate(rowData)"
          >
            <font-awesome-icon :icon="['fas', 'copy']" />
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
  <tarif-grille-tarifs v-if="computedData.selected" :grille="computedData.selected" />
</template>
