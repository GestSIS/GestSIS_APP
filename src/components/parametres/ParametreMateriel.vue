<script setup>
import { useMaterielStore } from "../../stores/intervention/Materiel.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { computed } from "vue";
import { useSubmit } from "../../composables/useSubmit.js";

const materielStore = useMaterielStore();
const uniteStore = useUniteStore();

await materielStore.fetchMateriels();

const fields = [
  { title: "Tri", key: "tri" },
  { title: "Actif", key: "statut", type: Boolean },
  { title: "Désignation", key: "designation" },
  { title: "Prix de forfait", key: "forfait" },
  { title: "Prix de l'unité", key: "unite" },
  { title: "Type d'unité", key: "type_unite" },
  { title: "Actions", slot: "actions" },
];

const listeMateriel = computed(() =>
  materielStore.liste
    .map((m) => ({
      ...m,
      type_unite: uniteStore.liste.find((u) => u.id == m.type_unite_id)?.unite ?? "-",
    }))
    .sort((a, b) => a.tri - b.tri),
);

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const ajoutMateriel = () => showModal({ component: "ModalMaterielIntervention", data: {} });
const updateMateriel = (materiel) =>
  showModal({
    component: "ModalMaterielIntervention",
    data: { ...materiel },
  });
const deleteMateriel = async (materiel) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce matériel ?",
      "Attention, la suppression d'un matériel est irréversible !",
    )
  ) {
    await submit(
      () => materielStore.removeMateriel(materiel.id),
      "Erreur lors de la suppression",
      "Matériel supprimé.",
    );
  }
};
</script>

<template>
  <base-card title="Matériel consommable et en prêt">
    <template #header>
      <button type="button" class="btn-solid theme-primary" @click="ajoutMateriel()">
        Ajouter du matériel
      </button>
    </template>
    <template #body-table>
      <base-table
        :data="listeMateriel"
        :fields="fields"
        no-data="Aucun materiel"
        :selectable="true"
      >
        <template #actions="{ rowData }">
          <button
            aria-label="Modifier"
            type="button"
            class="btn-sm btn-outline theme-primary border-0"
            @click="updateMateriel(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
          <button
            aria-label="Supprimer"
            :disabled="isSubmitting"
            type="button"
            class="btn-sm btn-outline theme-danger border-0"
            @click="deleteMateriel(rowData)"
          >
            <font-awesome-icon :icon="['far', 'trash-alt']" />
          </button>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
