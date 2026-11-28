<script setup>
import { ref } from "vue";
import { useSapeurStore } from "../stores/sapeur/Sapeur";
import { useModalStore } from "../stores/common/Modal";
import ExerciceComptable from "/src/components/exercice_comptable/ExerciceComptable.vue";
import PublipostageService from "/src/services/PublipostageService.js";
import { useDownload } from "../composables/useDownload.js";

const { download } = useDownload();

useSapeurStore().fetchSapeurs();

const sapeurIds = ref([]);

const publipostage = () =>
  download(
    () => PublipostageService.downloadExcel(sapeurIds.value),
    "Erreur lors de la génération du fichier Excel.",
  );

const { showModal } = useModalStore();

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
      <div class="sm:col-6">
        <nav aria-label="breadcrumb">
          <ol class="breadcrumb m-5">
            <li class="breadcrumb-item">
              <router-link class="breadcrumb-link" :to="{ name: 'accueil' }">Accueil</router-link>
            </li>
            <li class="breadcrumb-divider" aria-hidden="true"></li>
            <li class="breadcrumb-item active" aria-current="page">
              <span class="breadcrumb-link active">Publipostage</span>
            </li>
          </ol>
        </nav>
      </div>
      <div class="sm:col-6 d-flex justify-content-end">
        <exercice-comptable />
      </div>
    </div>
    <base-card title="Publipostage" class="sm:col-6">
      <template #body>
        <h5>Sélection des sapeurs</h5>
        <div class="input-group mb-5">
          <input
            type="text"
            disabled
            class="form-control"
            :value="
              sapeurIds.length <= 0
                ? 'Tous les sapeurs'
                : sapeurIds.length + ' sapeurs sélectionnés'
            "
            @click="select"
          />
          <button class="btn-outline theme-primary" @click="select">Sélection</button>
          <button
            v-if="sapeurIds.length > 0"
            class="btn-outline theme-danger"
            @click="resetSelection"
          >
            Réinitialiser
          </button>
        </div>
        <button class="btn-solid theme-primary mb-3" @click="publipostage">
          <font-awesome-icon :icon="['fas', 'download']" /> Fichier Excel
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
