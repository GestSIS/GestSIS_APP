<script setup>
import { useModalStore } from "../../stores/common/Modal.js";
const { closeModal } = useModalStore();
</script>

<template>
  <div>
    <div class="dialog-header">
      <h5 class="dialog-title">Chargement en cours ...</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
      <div class="d-flex justify-content-center">
        <div class="spinner-border" role="status">
          <span class="visually-hidden">Chargement...</span>
        </div>
      </div>
    </div>
  </div>
</template>
