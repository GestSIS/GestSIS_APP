<script setup>
import { reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useControleMedicalTypeStore } from "../../stores/controleMedical/ControleMedicalType.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  expirable: false,
  actif: 1,
  ...data,
});

const controleMedicalTypeStore = useControleMedicalTypeStore();
const { closeModal } = useModalStore();

const save = async () => {
  const { ok } = await submit(async () => {
    if (form?.id) {
      await controleMedicalTypeStore.updateType(form);
    } else {
      await controleMedicalTypeStore.addType(form);
    }
  });
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un contrôle médical type</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input v-model="form.tri" label="Tri" required :error="errors['tri']" class="mb-3" />
      <base-input
        v-model="form.designation"
        label="Désignation"
        required
        :error="errors['designation']"
        class="mb-3"
      />
      <base-textarea
        v-model="form.remarque"
        label="Remarque"
        :error="errors['remarque']"
        class="mb-3"
      />
      <base-input
        v-model="form.duree_validite"
        label="Validité"
        :error="errors['duree_validite']"
        class="mb-3"
      />
      <base-checkbox class="mb-3" v-model="form.expirable" label="Expirable" />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
