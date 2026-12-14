<script setup>
import { computed, ref } from "vue";
import { useSapeurStore } from "../stores/sapeur/Sapeur";
import { useModalStore } from "../stores/common/Modal";
import ExerciceComptable from "/src/components/exercice_comptable/ExerciceComptable.vue";
import PublipostageService from "/src/services/PublipostageService.js";
import SapeurService from "../services/SapeurService.js";
import permissions from "../composables/permissions.js";
import { useDownload } from "../composables/useDownload.js";
import { useHasPermission } from "../composables/useHasPermission.js";
import { useNotification } from "../composables/useNotification.js";
import { useSubmit } from "../composables/useSubmit.js";
import { STATUT } from "../tools/sapeur.js";

const { download } = useDownload();

const sapeurStore = useSapeurStore();
sapeurStore.fetchSapeurs();

const sapeurIds = ref([]);
// Sans sélection : les sapeurs actifs, comme le fichier Excel
const sapeurs = computed(() =>
  sapeurStore.liste.filter((s) =>
    sapeurIds.value.length > 0 ? sapeurIds.value.includes(s.id) : s.statut_sapeur === STATUT.ACTIF,
  ),
);

const publipostage = () =>
  download(
    () => PublipostageService.downloadExcel(sapeurIds.value),
    "Erreur lors de la génération du fichier Excel.",
  );

const notify = useNotification();
const email = () => {
  const emails = sapeurs.value.map((s) => s.email).filter((e) => e);
  if (emails.length < sapeurs.value.length) {
    notify.alert(`${sapeurs.value.length - emails.length} personne(s) sans adresse email`);
  }
  if (emails.length > 0) {
    const link = document.createElement("a");
    link.href = "mailto:?bcc=" + emails.join(", ");
    link.click();
  }
};

const { showModal } = useModalStore();

const hasSmsEnvoiePermission = useHasPermission(permissions.SMS.ENVOIE);
const { isSubmitting, submit } = useSubmit();
const sms = async () => {
  const { ok, data: telephones } = await submit(
    () => SapeurService.getSapeursTelephones(),
    "Erreur lors de la récupération des téléphones.",
  );
  if (ok) {
    showModal({
      component: "ModalSms",
      size: 1,
      data: sapeurs.value.map((s) => ({
        ...s,
        telephones: telephones.find((t) => t.id === s.id)?.telephones ?? [],
      })),
    });
  }
};

const resetSelection = () => (sapeurIds.value = []);
const select = () => {
  showModal({
    component: "ModalSapeurSelect",
    size: 1,
    callback: (res) => {
      if (res) {
        sapeurIds.value = res.tous;
      }
      return Promise.resolve();
    },
    data: { ids: sapeurIds.value.slice(0) },
  });
};
</script>

<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-sm-6">
        <nav aria-label="breadcrumb">
          <ol class="breadcrumb m-3">
            <li class="breadcrumb-item">
              <router-link :to="{ name: 'accueil' }">Accueil</router-link>
            </li>
            <li class="breadcrumb-item active" aria-current="page">Publipostage</li>
          </ol>
        </nav>
      </div>
      <div class="col-sm-6 d-flex justify-content-end">
        <exercice-comptable />
      </div>
    </div>
    <base-card title="Publipostage" class="col-sm-6">
      <template #body>
        <h5>Sélection des sapeurs</h5>
        <base-input
          :model-value="
            sapeurIds.length <= 0 ? 'Tous les sapeurs' : sapeurIds.length + ' sapeurs sélectionnés'
          "
          aria-label="Sapeurs sélectionnés"
          disabled
          class="mb-3"
        >
          <template #append>
            <button class="btn btn-outline-primary" @click="select">Sélection</button>
            <button
              v-if="sapeurIds.length > 0"
              class="btn btn-outline-danger"
              @click="resetSelection"
            >
              Réinitialiser
            </button>
          </template>
        </base-input>
        <button class="btn btn-primary mb-2" @click="publipostage">
          <font-awesome-icon :icon="['fas', 'download']" /> Fichier Excel
        </button>
        <button class="btn btn-primary mb-2 ms-2" @click="email">
          <font-awesome-icon :icon="['fas', 'envelope']" /> Email
        </button>
        <button
          v-if="hasSmsEnvoiePermission"
          class="btn btn-primary mb-2 ms-2"
          :disabled="isSubmitting"
          @click="sms"
        >
          <font-awesome-icon :icon="['fas', 'comment-sms']" /> SMS
        </button>
      </template>
    </base-card>
  </div>
</template>

<style>
.m-td-0 > td {
  padding: 0 !important;
}
</style>
