<script setup>
import { computed, reactive } from "vue";
import { useFonctionStore } from "../../stores/sapeur/Fonction.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  remarque: "",
  ...data,
});

const fonctionStore = useFonctionStore();
const sapeurStore = useSapeurStore();
const fonctions = computed(() =>
  fonctionStore.liste.filter((f) => f.actif || f.id === form.fonction_id),
);

const { closeModal } = useModalStore();

// TODO: Empêcher fonctions à double
const save = async () => {
  const action =
    (form.id || 0) === 0 ? sapeurStore.addSapeurFonction : sapeurStore.editSapeurFonction;
  const { ok } = await submit(() => action(form));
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
        <label for="debut">Début</label>
        <input
          id="debut"
          v-model="form.debut"
          required
          type="date"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['debut'] }"
        />
      </div>
      <div class="mb-5">
        <label for="fin">Fin</label>
        <input
          id="fin"
          v-model="form.fin"
          type="date"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['fin'] }"
        />
      </div>
      <base-select
        v-model="form.fonction_id"
        :required="true"
        class="mb-5"
        :class="{ 'is-invalid': errors['fonction_id'] }"
        label="Fonction"
        display-key="nom"
        :options="fonctions"
      />
      <div class="mb-5">
        <label for="remarque">Remarque</label>
        <input
          id="remarque"
          v-model="form.remarque"
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['remarque'] }"
        />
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
