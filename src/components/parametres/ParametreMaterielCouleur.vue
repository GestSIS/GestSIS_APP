<script setup>
import { computed } from "vue";
import { useCouleurStore } from "../../stores/materiel/Couleur";
import TagCouleur from "../materiel/TagCouleur.vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";

const couleurStore = useCouleurStore();

await couleurStore.fetchCouleurs();
const couleurs = computed(() =>
  couleurStore.liste.slice().sort((c1, c2) => c1.nom.localeCompare(c2.nom)),
);

const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const ajout = () => {
  showModal({ component: "ModalCouleur", data: {} });
};
const update = (elem) => {
  showModal({
    component: "ModalCouleur",
    data: { ...elem },
  });
};
const remove = async (elem) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cette couleur ?",
      "Attention, la suppression d'une couleur est irréversible !",
    )
  ) {
    await submit(
      () => couleurStore.removeCouleur(elem.id),
      "Impossible de supprimer cette couleur",
      "Couleur supprimée.",
    );
  }
};

const fields = [
  { title: "Couleur", slot: "couleur" },
  { title: "Actif", type: Boolean, key: "statut" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <base-card title="Couleurs">
    <template #header>
      <button type="button" class="btn-solid theme-primary" @click="ajout">Ajouter</button>
    </template>
    <template #body-table>
      <base-table :data="couleurs" :fields="fields" :selectable="true" no-data="Aucune couleur">
        <template #couleur="{ rowData }">
          <tag-couleur :couleur="rowData">A</tag-couleur>
          {{ rowData.nom }}
        </template>
        <template #actions="{ rowData }">
          <button
            aria-label="Modifier"
            type="button"
            class="btn-sm btn-outline theme-primary border-0"
            @click="update(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
          <button
            aria-label="Supprimer"
            :disabled="isSubmitting"
            type="button"
            class="btn-sm btn-outline theme-danger border-0"
            @click="remove(rowData)"
          >
            <font-awesome-icon :icon="['far', 'trash-alt']" />
          </button>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
