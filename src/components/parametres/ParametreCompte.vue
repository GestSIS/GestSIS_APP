<script setup>
import { computed } from "vue";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useImputationStore } from "../../stores/comptabilite/Imputation.js";
import { useFonctionStore } from "../../stores/sapeur/Fonction.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";

const compteStore = useCompteStore();
const imputationStore = useImputationStore();
const fonctionStore = useFonctionStore();
const uniteStore = useUniteStore();

const loadIndemnites = imputationStore.fetchFraisIndemnitesTypes();
const loadFonctions = fonctionStore.fetchFonctions();
const loadComptes = compteStore.fetchComptes();
const loadUnites = uniteStore.fetchUnites();

await Promise.all([loadIndemnites, loadFonctions, loadComptes, loadUnites]);

const fields = [
  { title: "Numéro", key: "numero" },
  { title: "Désignation", key: "designation" },
  { title: "Produit / Charge", key: "typeLabel" },
  { title: "Actions", slot: "actions" },
];
const listeCompte = computed(() =>
  compteStore.liste
    .map((c) => ({ ...c, typeLabel: c.produit ? "Produit" : "Charge" }))
    .sort((a, b) => a.numero.localeCompare(b.numero)),
);

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const ajoutCompte = () => showModal({ component: "ModalCompte", data: {} });
const updateCompte = (compte) => showModal({ component: "ModalCompte", data: { ...compte } });
const deleteCompte = async (compteId) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce compte ?",
      "Attention, la suppression d'un compte est irréversible !",
    )
  ) {
    await submit(
      () => compteStore.removeCompte(compteId),
      "Erreur lors de la suppression",
      "Compte supprimé.",
    );
  }
};
</script>

<template>
  <base-card title="Comptes">
    <template #header>
      <button type="button" class="btn-solid theme-primary" @click="ajoutCompte">
        Ajouter un compte
      </button>
    </template>
    <template #body-table>
      <base-table :data="listeCompte" :fields="fields" no-data="Aucun compte" :selectable="true">
        <template #actions="{ rowData }">
          <button
            aria-label="Modifier"
            type="button"
            class="btn-sm btn-outline theme-primary border-0"
            @click="updateCompte(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
          <button
            aria-label="Supprimer"
            :disabled="isSubmitting"
            type="button"
            class="btn-sm btn-outline theme-danger border-0"
            @click="deleteCompte(rowData?.id)"
          >
            <font-awesome-icon :icon="['far', 'trash-alt']" />
          </button>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
