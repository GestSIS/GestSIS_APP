<script setup>
import { toLocalIsoDate } from "../../tools/index.js";
import { ref } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import SapeurService from "../../services/SapeurService";
import { useDownload } from "../../composables/useDownload.js";

const date = ref(toLocalIsoDate());

const { closeModal } = useModalStore();
const { download } = useDownload();

const confirmer = () => {
  download(
    () => SapeurService.listeFssp(date.value),
    "Erreur lors de la génération de la liste FSSP",
  );
};
</script>

<template>
  <div>
    <div class="modal-header">
      <h5 class="modal-title">Impression liste FSSP</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="modal-body">
      <base-input v-model="date" label="Date" id="date" type="date" class="mb-3" />
    </div>
    <div class="modal-footer">
      <button ref="cancelButton" type="button" class="btn btn-secondary" @click="closeModal">
        Annuler
      </button>
      <button type="button" class="btn btn-primary" @click="confirmer()">Confirmer</button>
    </div>
  </div>
</template>
