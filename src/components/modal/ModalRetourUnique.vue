<script setup>
import { toDateInputValue, toLocalIsoDate } from "../../tools/index.js";
import { ref } from "vue";
import ArticleService from "../../services/materiel/ArticleService";
import SelectEmplacement from "../materiel/SelectEmplacement.vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data, callback } = defineProps({
  data: {
    type: Object,
    required: true,
  },
  callback: {
    type: Function,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const date = ref(toLocalIsoDate());
// Le retour ne peut pas précéder le début de l'attribution en cours.
const dateMin = toDateInputValue(data.attribution);
const emplacement_id = ref(null);

const { closeModal } = useModalStore();
const save = async () => {
  if (!emplacement_id.value) {
    errors.value = { emplacement: ["Veuillez sélectionner un emplacement"] };
    return;
  }
  const { ok } = await submit(() =>
    ArticleService.retourArticles(emplacement_id.value, {
      date: date.value,
      articleIds: [data.id],
    }),
  );
  if (ok) {
    callback();
    closeModal();
  }
};
</script>

<template>
  <div>
    <div class="modal-header">
      <h5 class="modal-title">Retour matériel</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="date"
        label="Date du retour"
        type="date"
        :min="dateMin"
        :max="toLocalIsoDate()"
        :error="errors['attributions.0.date']"
        class="mb-3"
      />
      <select-emplacement
        v-model="emplacement_id"
        label="Emplacement"
        class="mb-3"
        :error="errors['emplacement']"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="button" class="btn btn-primary" @click="save">
        Valider
      </button>
    </div>
  </div>
</template>

<style>
:root {
  --vs-option-padding: 4px 6px;
}
</style>
