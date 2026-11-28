<script setup>
import { computed } from "vue";
import { indexedData } from "../../tools/index.js";
import { useCouleurStore } from "../../stores/materiel/Couleur";
import { useEmplacementStore } from "../../stores/materiel/Emplacement";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import TagCouleur from "../materiel/TagCouleur.vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";

const couleurStore = useCouleurStore();
const emplacementStore = useEmplacementStore();
const localiteStore = useLocaliteStore();

await Promise.all([
  couleurStore.fetchCouleurs(),
  emplacementStore.fetchEmplacements(),
  localiteStore.fetchLocalites(),
]);

const indexedCouleurs = computed(() => indexedData(couleurStore.liste));
const indexedLocalites = computed(() => indexedData(localiteStore.liste));

const hangars = computed(() => emplacementStore.liste.filter((e) => e.hangar != null));

const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const ajout = () => showModal({ component: "ModalHangar", data: {} });
const update = (elem) =>
  showModal({
    component: "ModalHangar",
    data: { ...elem },
  });
const remove = async (elem) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce hangar ?",
      "Attention, la suppression de cet élément est irréversible !",
    )
  ) {
    await submit(
      () => emplacementStore.removeEmplacement(elem.id),
      "Erreur lors de la suppression",
      "Hangar supprimé.",
    );
  }
};

const fields = [
  { title: "Hangar", slot: "hangar" },
  { title: "Adresse", slot: "adresse" },
  { title: "Actif", key: "statut", type: Boolean },
  { title: "Remarque", key: "remarque" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <base-card title="Hangars">
    <template #header>
      <button type="button" class="btn-solid theme-primary me-3" @click="ajout">
        Ajouter un hangar
      </button>
    </template>
    <template #body-table>
      <base-table :data="hangars" :fields="fields" no-data="Aucun hangar">
        <template #hangar="{ rowData }">
          <tag-couleur :couleur="indexedCouleurs[rowData.couleur_id]">
            {{ rowData.designation }}
          </tag-couleur>
        </template>
        <template #adresse="{ rowData }">
          {{ [rowData.hangar.rue, rowData.hangar.no_rue].filter(Boolean).join(" ") }}
          <span v-if="rowData.hangar.rue || rowData.hangar.no_rue">, </span>
          {{ indexedLocalites[rowData.hangar.localite_id]?.designation }}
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
