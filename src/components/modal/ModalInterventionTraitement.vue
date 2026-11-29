<script setup>
import { reactive } from "vue";
import { useInterventionTraitementStore } from "../../stores/intervention/InterventionTraitement.js";
import { useModalStore } from "../../stores/common/Modal.js";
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

const traitementStore = useInterventionTraitementStore();
const { closeModal } = useModalStore();

const save = async () => {
  const { ok } = await submit(async () => {
    if (form.id) {
      await traitementStore.updateTraitement(form);
    } else {
      await traitementStore.addTraitement(form);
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
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un traitement</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input v-model="form.tri" label="Tri" id="tri" :error="errors['tri']" class="mb-3" />
      <base-input
        v-model="form.designation"
        label="Désignation"
        :error="errors['designation']"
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
