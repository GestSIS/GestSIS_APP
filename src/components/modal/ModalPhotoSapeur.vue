<script setup>
import { ref, useTemplateRef } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useModalStore } from "../../stores/common/Modal.js";

import { Cropper } from "vue-advanced-cropper";
import "vue-advanced-cropper/dist/style.css";

const { callback, data } = defineProps({
  data: {
    type: [Object, String],
    default: null,
  },
  callback: {
    type: Function,
    required: true,
  },
});

const img = ref(data); //'https://images.pexels.com/photos/226746/pexels-photo-226746.jpeg',
const defaultSize = ref(null);
const fileReader = ref(new FileReader());
fileReader.value.onload = function () {
  img.value = this.result;
};

const { closeModal } = useModalStore();
const notify = useNotification();

const cropperComponent = useTemplateRef("cropper");
const loadFile = (file) => {
  if (file) {
    fileReader.value.readAsDataURL(file);
  }
};
const save = () => {
  const { canvas } = cropperComponent.value.getResult();
  const image = canvas.toDataURL();
  canvas.toBlob((blob) => {
    defaultSize.value = {
      width: 256,
    };

    callback({ image, blob })
      .then((close) => {
        if (close ?? true) {
          closeModal();
        }
      })
      .catch((err) => {
        notify.alert(err?.message || "Erreur lors de la modification de l'image");
      });
  }, "image/jpeg");
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ data ? "Modifier" : "Ajouter" }} une photo</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input-file
        aria-label="Photo"
        accept="image/*"
        class="mb-3"
        @update:model-value="loadFile"
      />
      <cropper
        ref="cropper"
        class="cropper"
        :src="img"
        :canvas="{
          maxWidth: 256,
        }"
        :stencil-props="{
          aspectRatio: 10 / 12,
        }"
        :default-size="defaultSize"
      ></cropper>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button type="submit" class="btn btn-primary" :disabled="!img">
        {{ data ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.cropper {
  height: 400px;
  background: #ddd;
}
</style>
