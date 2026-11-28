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
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} une catégorie d'exercice</h5>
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
        <label for="designation">Désignation</label>
        <input
          id="designation"
          v-model="form.designation"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['designation'] }"
        />
      </div>
      <div class="mb-5">
        <label for="duree_base">Durée standard</label>
        <input
          id="duree_base"
          v-model="form.duree_base"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['duree_base'] }"
        />
      </div>
      <div class="mb-5">
        <div class="form-field">
          <input id="amendable-modal" v-model="form.amendable" type="checkbox" class="check" />
          <label for="amendable-modal">Amendable</label>
        </div>
      </div>
      <div class="mb-5">
        <div class="form-field">
          <input
            id="status-modal"
            v-model="form.statut"
            type="checkbox"
            class="check"
            :true-value="1"
          />
          <label for="status-modal">Actif</label>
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
