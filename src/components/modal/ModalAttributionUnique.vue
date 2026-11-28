<script setup>
import { toLocalIsoDate } from "../../tools/index.js";
import { computed, ref } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import ArticleService from "../../services/materiel/ArticleService";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { STATUT } from "../../tools/sapeur.js";

const { data, callback } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
  callback: {
    type: Function,
    default: () => {},
  },
});

const sapeurStore = useSapeurStore();
await sapeurStore.fetchSapeurs();
const sapeurs = computed(() =>
  sapeurStore.liste.filter(
    (s) => s.statut_sapeur === STATUT.ACTIF || s.statut_civil === STATUT.ACTIF,
  ),
);

const { errors, isSubmitting, submit } = useSubmit();
const form = ref({
  date: toLocalIsoDate(),
  sapeur_id: null,
  id: data?.id,
});

const { closeModal } = useModalStore();
const save = async () => {
  const { ok } = await submit(
    () =>
      ArticleService.attribuerArticles(form.value.sapeur_id, {
        date: form.value.date,
        articleIds: [form.value.id],
      }),
    "Erreur lors de l'attribution du matériel",
  );
  if (ok) {
    closeModal();
    callback();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="dialog-header">
      <h5 class="dialog-title">Attribuer du matériel</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="date">Date attribution</label>
        <input
          id="date"
          v-model="form.date"
          type="date"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['attributions.0.date'] }"
        />
      </div>
      <base-select
        v-model="form.sapeur_id"
        class="mb-5"
        label="Sapeur"
        display-key="nom_prenom"
        :options="sapeurs"
        :select-class="{ 'is-invalid': errors['attributions.0.sapeur_id'] }"
      />
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        Attribuer
      </button>
    </div>
  </form>
</template>
