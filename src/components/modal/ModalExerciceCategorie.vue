<script setup>
import { computed, reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useExerciceCategorieStore } from "../../stores/exercice/ExerciceCategorie.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  amendable: true,
  statut: 1,
  ...data,
});

const exerciceCategorieStore = useExerciceCategorieStore();
const { closeModal } = useModalStore();

const save = async () => {
  form.statut = form.statut ? 1 : 0;
  const action =
    (form.id || 0) === 0
      ? exerciceCategorieStore.addExerciceCategorie
      : exerciceCategorieStore.updateExerciceCategorie;
  const { ok } = await submit(() => action(form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} une catégorie d'exercice</h5>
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
      <base-input
        v-model="form.duree_base"
        label="Durée standard"
        required
        :error="errors['duree_base']"
        class="mb-3"
      />
      <base-checkbox v-model="form.amendable" label="Amendable" class="mb-3" />
      <base-checkbox v-model="form.statut" label="Actif" :true-value="1" class="mb-3" />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
