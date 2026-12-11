<script setup>
import { computed, reactive } from "vue";
import { useGradeStore } from "../../stores/sapeur/Grade.js";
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

const gradeStore = useGradeStore();
const sapeurStore = useSapeurStore();
const grades = computed(() => gradeStore.liste);

const { closeModal } = useModalStore();

const save = async () => {
  const { ok } = await submit(() =>
    ((form.id || 0) === 0 ? sapeurStore.addSapeurGrade : sapeurStore.editSapeurGrade)(form),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} une promotion</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="form.date"
        label="Date de la promotion"
        type="date"
        :error="errors['date']"
        class="mb-3"
      />
      <base-select
        v-model="form.grade_id"
        class="mb-3"
        :error="errors['grade_id']"
        label="Grade"
        :options="grades"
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
