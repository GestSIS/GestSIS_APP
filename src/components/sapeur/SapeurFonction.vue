<script setup>
import { computed, ref, watchEffect } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useFonctionStore } from "../../stores/sapeur/Fonction.js";
import { useModalStore } from "../../stores/common/Modal.js";
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";

const sapeurStore = useSapeurStore();
const fonctionStore = useFonctionStore();
const loading = ref(true);

watchEffect(async () => {
  loading.value = true;
  await sapeurStore.fetchSapeurFonctions(sapeurStore.active.id);
  loading.value = false;
});
await fonctionStore.fetchFonctions();

const activeSapeurFonctions = computed(() =>
  sapeurStore.active.fonctions
    .slice()
    .sort((a, b) => b.debut.localeCompare(a.debut))
    .map((f) => ({
      ...f,
      fonction: fonctionStore.liste.find((fonction) => fonction.id == f.fonction_id)?.nom,
      actif: fonctionStore.liste.find((fonction) => fonction.id == f.fonction_id)?.actif,
    })),
);
const hasEditPermission = useHasPermission(permissions.SAPEUR.MODIFICATION);

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const newFonction = () => {
  showModal("ModalSapeurFonction");
};
const editFonction = (fonction) => {
  showModal({ component: "ModalSapeurFonction", data: fonction });
};
const supprimerFonction = async (fonction) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cette fonction ?",
      "Attention, la suppression d'une fonction est irréversible ! Toutes les données de cette fonction seront perdues !",
    )
  ) {
    await submit(
      () => sapeurStore.removeSapeurFonction(fonction?.id),
      "Erreur lors de la suppression de la fonction.",
      "Fonction supprimée.",
    );
  }
};

const fields = [
  { title: "Début", key: "debut", type: Date },
  { title: "Fin", key: "fin", slot: "fin" },
  { title: "Fonction", key: "fonction" },
  { title: "Remarques", key: "remarque" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <base-card title="Fonctions">
    <template #header>
      <button
        v-if="hasEditPermission"
        type="button"
        class="btn-solid theme-primary"
        @click="newFonction"
      >
        Ajouter une fonction
      </button>
    </template>
    <template #body-table>
      <base-table
        :loading="loading"
        :fields="fields"
        :data="activeSapeurFonctions"
        no-data="Aucune fonction"
      >
        <template #fin="{ rowData }">
          {{ rowData.fin ? new Date(rowData.fin).toLocaleDateString("fr-CH") : "" }}
          <font-awesome-icon
            v-if="rowData.fin === null && !rowData.actif"
            v-tooltip.bottom="
              'Fonction inactive, vous devriez mettre une date de fin à cette fonction !'
            "
            class="fg-danger"
            :icon="['fas', 'info-circle']"
          />
        </template>
        <template #actions="{ rowData }">
          <button
            v-if="hasEditPermission"
            aria-label="Modifier"
            type="button"
            class="btn-sm btn-outline theme-primary border-0"
            @click="editFonction(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
          <button
            aria-label="Supprimer"
            :disabled="isSubmitting"
            v-if="hasEditPermission"
            type="button"
            class="btn-sm btn-outline theme-danger border-0"
            @click="supprimerFonction(rowData)"
          >
            <font-awesome-icon :icon="['far', 'trash-alt']" />
          </button>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
