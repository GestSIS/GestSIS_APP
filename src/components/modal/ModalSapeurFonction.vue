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
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} une fonction</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="form.debut"
        label="Début"
        required
        type="date"
        :error="errors['debut']"
        class="mb-3"
      />
      <base-input v-model="form.fin" label="Fin" type="date" :error="errors['fin']" class="mb-3" />
      <base-select
        v-model="form.fonction_id"
        :required="true"
        class="mb-3"
        :error="errors['fonction_id']"
        label="Fonction"
        display-key="nom"
        :options="fonctions"
      />
      <base-input
        v-model="form.remarque"
        label="Remarque"
        :error="errors['remarque']"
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
