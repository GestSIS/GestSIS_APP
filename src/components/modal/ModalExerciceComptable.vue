<script setup>
import { reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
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

const exerciceComptableStore = useExerciceComptableStore();
const { closeModal } = useModalStore();

const presetDebutFin = () => {
  const annee = parseInt(form.annee);
  if (!form.designation) {
    form.designation = "Exercice comptable " + annee;
  }
  if (!form.debut) {
    form.debut = annee + "-01-01";
    form.fin = annee + "-12-31";
  }
};

const save = async () => {
  const action =
    (form.id || 0) === 0
      ? exerciceComptableStore.addExerciceComptable
      : exerciceComptableStore.updateExerciceComptable;
  const { ok } = await submit(() => action(form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un exercice comptable</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="form.annee"
        label="Année"
        required
        type="number"
        @focusout="presetDebutFin"
        :error="errors['annee']"
        class="mb-3"
      />
      <base-input
        v-model="form.designation"
        label="Désignation"
        required
        :error="errors['designation']"
        class="mb-3"
      />
      <base-input
        v-model="form.debut"
        label="Début"
        required
        type="date"
        :error="errors['debut']"
        class="mb-3"
      />
      <base-input
        v-model="form.fin"
        label="Fin"
        required
        type="date"
        :error="errors['fin']"
        class="mb-3"
      />
      <base-checkbox
        v-model="form.boucle"
        label="Bouclé"
        :true-value="1"
        :false-value="0"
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
