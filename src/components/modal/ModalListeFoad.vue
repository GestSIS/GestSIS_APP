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
    () => SapeurService.listeFoad(date.value),
    "Erreur lors de la génération de la liste Foad",
  );
};
</script>

<template>
  <div>
    <div class="dialog-header">
      <h5 class="dialog-title">Impression liste Foad</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="numero">Date</label>
        <input id="date" v-model="date" type="date" class="form-control form-control-sm" />
      </div>
    </div>
    <div class="dialog-footer">
      <button autofocus type="button" class="btn-solid theme-secondary" @click="closeModal">
        Annuler
      </button>
      <button type="button" class="btn-solid theme-primary" @click="confirmer()">Confirmer</button>
    </div>
  </div>
</template>
