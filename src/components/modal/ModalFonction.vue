<script setup>
import { reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useFonctionStore } from "../../stores/sapeur/Fonction.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  cumulable: false,
  actif: true,
  ...data,
});

const fonctionStore = useFonctionStore();

const { closeModal } = useModalStore();
const save = async () => {
  const { ok } = await submit(() =>
    (form?.id ? fonctionStore.updateFonction : fonctionStore.addFonction)(form),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} une fonction</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input v-model="form.tri" label="Tri" required :error="errors['tri']" class="mb-3" />
      <base-input v-model="form.nom" label="Nom" required :error="errors['nom']" class="mb-3" />
      <base-input
        v-model="form.abreviation"
        label="Abréviation"
        required
        :error="errors['abreviation']"
        class="mb-3"
      />
      <base-checkbox class="mb-3" v-model="form.cumulable" label="Cumulable" />
      <base-checkbox class="mb-3" v-model="form.actif" label="Actif" />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
