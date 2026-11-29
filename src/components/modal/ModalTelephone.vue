<script setup>
import { reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useTelephoneStore } from "../../stores/sapeur/Telephone.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  ...data,
});

const { closeModal } = useModalStore();
const telephoneStore = useTelephoneStore();

const save = async () => {
  const { ok } = await submit(() =>
    ((form.id || 0) === 0 ? telephoneStore.addTelephone : telephoneStore.updateTelephone)(form),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un téléphone</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input v-model="form.tri" label="Tri" required :error="errors['tri']" class="mb-3" />
      <base-input v-model="form.nom" label="Nom" required :error="errors['nom']" class="mb-3" />
      <base-input
        v-model="form.numero"
        label="Numéro"
        required
        :error="errors['numero']"
        class="mb-3"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
