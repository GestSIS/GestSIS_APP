<script setup>
import { computed, ref } from "vue";
import { useAuthStore } from "../stores/auth/Auth.js";
import { useModalStore } from "../stores/common/Modal.js";
import { useMaterielStore } from "../stores/intervention/Materiel.js";
import { useMaterielMigrationStore } from "../stores/intervention/MaterielMigration.js";
import { useSubmit } from "../composables/useSubmit.js";

// Page temporaire, sans lien depuis l'application : disparaît avec l'ancien matériel d'intervention
const authStore = useAuthStore();
const migrationStore = useMaterielMigrationStore();
const materielStore = useMaterielStore();
const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();

await migrationStore.fetchMigration();

const sis = computed(() =>
  authStore.organisations.find((o) => o.org_key === authStore.organisation.activeKey),
);

const afficherTout = ref(false);

const restants = computed(() => migrationStore.materiels.filter((m) => m.nb_lignes > 0));
const nbLignes = computed(() => restants.value.reduce((total, m) => total + m.nb_lignes, 0));
const materiels = computed(() => (afficherTout.value ? migrationStore.materiels : restants.value));
const types = computed(() =>
  migrationStore.types.filter((t) => t.disponible_intervention || t.nb_lignes > 0),
);

const migrer = (materiel) => showModal({ component: "ModalMigrerMateriel", data: materiel });

const supprimer = async (materiel) => {
  if (
    await confirm(
      `Supprimer « ${materiel.designation} » ?`,
      "Ce matériel n'est utilisé dans aucune intervention. Les anciennes versions du mobile ne pourront plus le proposer, et une intervention encore en attente d'envoi qui l'utilise serait refusée.",
    )
  ) {
    await submit(
      async () => {
        await materielStore.removeMateriel(materiel.id);
        await migrationStore.fetchMigration();
      },
      "Erreur lors de la suppression",
      "Matériel supprimé.",
    );
  }
};

const supprimerLignes = async (materiel) => {
  if (
    await confirm(
      `Retirer « ${materiel.designation} » des interventions ?`,
      `${materiel.nb_lignes} ligne(s), quantité totale ${materiel.quantite}, seront supprimées définitivement, y compris dans les interventions imputées. Le matériel lui-même reste dans la liste.`,
    )
  ) {
    await submit(
      () => migrationStore.supprimerLignes(materiel.id),
      "Erreur lors de la suppression des lignes",
      "Lignes supprimées.",
    );
  }
};

const statuts = { 0: "Vide", 1: "Saisie", 2: "Validée", 3: "Imputée" };

const fieldsMateriels = [
  { title: "Désignation", key: "designation" },
  { title: "Actif", key: "statut", type: Boolean },
  { title: "Unité", key: "unite" },
  { title: "Lignes à migrer", key: "nb_lignes" },
  { title: "Quantité totale", key: "quantite" },
  { title: "Actions", slot: "actions" },
];
const fieldsInterventions = [
  { title: "Date", key: "date_debut", type: Date },
  { title: "Intervention", slot: "objet" },
  { title: "Statut", key: "statut", formatter: (statut) => statuts[statut] },
  { title: "Quantité", key: "quantite" },
];
const fieldsTypes = [
  { title: "Désignation", key: "designation" },
  { title: "Catégorie", key: "categorie" },
  { title: "Disponible", key: "disponible_intervention", type: Boolean },
  { title: "Saisie des heures", key: "a_heures_utilisation", type: Boolean },
  { title: "Lignes", key: "nb_lignes" },
  { title: "Quantité totale", key: "quantite" },
  { title: "Heures totales", key: "heures_utilisation" },
];
</script>

<template>
  <div class="container-fluid mt-3">
    <base-card :title="`Migration du matériel d'intervention : ${sis?.nom}`">
      <template #body>
        <p class="mb-2">
          <strong v-if="nbLignes === 0" class="text-success">Migration terminée.</strong>
          <strong v-else>
            Lignes à migrer : {{ nbLignes }}, pour {{ restants.length }} matériel(s) sur
            {{ migrationStore.materiels.length }}.
          </strong>
        </p>
        <base-checkbox v-model="afficherTout" switch label="Afficher les matériels sans ligne" />
      </template>
      <template #body-table>
        <base-table
          :data="materiels"
          :fields="fieldsMateriels"
          :detail-row-column="true"
          :detail-row-column-hide-button="(m) => m.nb_lignes === 0"
          no-data="Aucun matériel à migrer"
        >
          <template #actions="{ rowData }">
            <button type="button" class="btn btn-sm btn-primary" @click="migrer(rowData)">
              <font-awesome-icon :icon="['fas', 'right-left']" />
              Migrer
            </button>
            <button
              v-if="rowData.nb_lignes === 0"
              type="button"
              class="btn btn-sm btn-outline-danger ms-2"
              :disabled="isSubmitting"
              @click="supprimer(rowData)"
            >
              <font-awesome-icon :icon="['far', 'trash-alt']" />
              Supprimer
            </button>
            <button
              v-else
              type="button"
              class="btn btn-sm btn-outline-danger ms-2"
              :disabled="isSubmitting"
              @click="supprimerLignes(rowData)"
            >
              <font-awesome-icon :icon="['far', 'trash-alt']" />
              Supprimer les lignes
            </button>
          </template>
          <template #detail-row="{ rowData }">
            <base-table :data="rowData.interventions" :fields="fieldsInterventions" hide-download>
              <template #objet="{ rowData: intervention }">
                <router-link
                  :to="{ name: 'intervention-materiel-vehicule', params: { id: intervention.id } }"
                >
                  {{ intervention.objet }}
                </router-link>
              </template>
            </base-table>
          </template>
        </base-table>
      </template>
    </base-card>

    <base-card title="Types utilisés ou disponibles en intervention" class="mt-3">
      <template #body-table>
        <base-table
          :data="types"
          :fields="fieldsTypes"
          no-data="Aucun type utilisé ou disponible en intervention"
        />
      </template>
    </base-card>
  </div>
</template>
