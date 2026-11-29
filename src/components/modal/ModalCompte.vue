<script setup>
import { reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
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

const compteStore = useCompteStore();
const { closeModal } = useModalStore();

const save = async () => {
  const action = form?.id ? "updateCompte" : "addCompte";
  const { ok } = await submit(() => compteStore[action](form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un compte</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="form.numero"
        label="Numéro"
        required
        :error="errors['numero']"
        class="mb-3"
      />
      <base-input
        v-model="form.designation"
        label="Désignation"
        required
        :error="errors['designation']"
        class="mb-3"
      />
      <base-select
        v-model="form.produit"
        :required="true"
        class="mb-3"
        label="Type comptable"
        :options="[
          { id: false, designation: 'Charge' },
          { id: true, designation: 'Produit' },
        ]"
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
