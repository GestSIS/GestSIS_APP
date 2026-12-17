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

const form = reactive({ designation: `${data.designation} (copie)` });

const router = useRouter();
const tarifGrilleStore = useTarifGrilleStore();
const { closeModal } = useModalStore();
const { errors, isSubmitting, submit } = useSubmit();

const duplicate = async () => {
  const { ok, data: grille } = await submit(
    () => tarifGrilleStore.dupliquerGrille(data.id, form.designation),
    "Erreur lors de la duplication",
    "Grille dupliquée.",
  );
  if (ok) {
    closeModal();
    router.push({ name: "param-facturation-tarif", params: { grilleId: grille.id } });
  }
};
</script>

<template>
  <form @submit.prevent="duplicate">
    <div class="modal-header">
      <h5 class="modal-title">Dupliquer la grille de tarifs</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <p>
        Une copie de <strong>{{ data.designation }}</strong> est créée avec tous ses tarifs. Vous
        pouvez ensuite adapter les prix sans toucher à l'original.
      </p>
      <base-input
        v-model="form.designation"
        label="Désignation"
        required
        :error="errors['designation']"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">Dupliquer</button>
    </div>
  </form>
</template>
