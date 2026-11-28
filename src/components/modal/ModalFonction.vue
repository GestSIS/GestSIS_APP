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
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} une fonction</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="tri">Tri</label>
        <input
          id="tri"
          v-model="form.tri"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['tri'] }"
        />
      </div>
      <div class="mb-5">
        <label for="nom">Nom</label>
        <input
          id="nom"
          v-model="form.nom"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['nom'] }"
        />
      </div>
      <div class="mb-5">
        <label for="abreviation">Abréviation</label>
        <input
          id="abreviation"
          v-model="form.abreviation"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['abreviation'] }"
        />
      </div>
      <div class="mb-5">
        <div class="form-field">
          <input
            id="fonction-cumulable-modal"
            v-model="form.cumulable"
            type="checkbox"
            class="check"
          />
          <label for="fonction-cumulable-modal">Cumulable</label>
        </div>
      </div>
      <div class="mb-5">
        <div class="form-field">
          <input id="fonction-actif-modal" v-model="form.actif" type="checkbox" class="check" />
          <label for="fonction-actif-modal">Actif</label>
        </div>
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
