<script setup>
import { reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useGradeStore } from "../../stores/sapeur/Grade.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const form = reactive({
  groupe: 1,
  ...data,
});

const gradeStore = useGradeStore();
const { closeModal } = useModalStore();
const { errors, isSubmitting, submit } = useSubmit();

const save = async () => {
  const action = (form.id || 0) === 0 ? gradeStore.addGrade : gradeStore.updateGrade;
  const { ok } = await submit(() => action(form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un grade</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input v-model="form.tri" label="Tri" required :error="errors['tri']" class="mb-3" />
      <base-input
        v-model="form.abreviation"
        label="Abréviation"
        required
        :error="errors['abreviation']"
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
        v-model="form.groupe"
        :required="true"
        class="mb-3"
        :error="errors['groupe']"
        label="Groupe"
        :options="[
          { id: 1, designation: 'Officier' },
          { id: 2, designation: 'Sous-Officier' },
          { id: 3, designation: 'Sapeur' },
        ]"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button type="submit" class="btn btn-primary" :disabled="isSubmitting">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
