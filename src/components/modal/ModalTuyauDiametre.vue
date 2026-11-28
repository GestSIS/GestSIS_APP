<script setup>
import { ref } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useTuyauDiametreStore } from "../../stores/materiel/TuyauDiametre.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const activeItem = ref({
  ...data,
});

const diametreStore = useTuyauDiametreStore();

const { closeModal } = useModalStore();
const save = async () => {
  const { ok } = await submit(() =>
    ((activeItem.value.id || 0) === 0
      ? diametreStore.addTuyauDiametre
      : diametreStore.updateTuyauDiametre)(activeItem.value),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <div>
    <div class="dialog-header">
      <h5 class="dialog-title">
        {{ activeItem.id ? "Modifier" : "Ajouter" }} un diamètre de tuyau
      </h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="diametre">Diamètre</label>
        <input
          id="diametre"
          v-model="activeItem.diametre"
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['diametre'] }"
        />
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal">Fermer</button>
      <button
        :disabled="isSubmitting"
        type="button"
        class="btn-solid theme-primary"
        @click="save()"
      >
        {{ activeItem.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </div>
</template>
