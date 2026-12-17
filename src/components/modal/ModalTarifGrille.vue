<script setup>
import { reactive } from "vue";
import { useRouter } from "vue-router";
import { useModalStore } from "../../stores/common/Modal.js";
import { useTarifGrilleStore } from "../../stores/facturation/TarifGrille.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const form = reactive({
  designation: "",
  actif: true,
  ...data,
});

const router = useRouter();
const tarifGrilleStore = useTarifGrilleStore();
const { closeModal } = useModalStore();
const { errors, isSubmitting, submit } = useSubmit();

const save = async () => {
  const action = form.id ? "updateGrille" : "addGrille";
  const { ok, data: grille } = await submit(() => tarifGrilleStore[action](form));
  if (ok) {
    closeModal();
    router.push({ name: "param-facturation-tarif", params: { grilleId: grille.id } });
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} une grille de tarifs</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="form.designation"
        label="Désignation"
        required
        :error="errors['designation']"
        class="mb-3"
      />
      <base-checkbox v-model="form.actif" label="Active" />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
