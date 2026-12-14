<script setup>
import { reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useEmplacementStore } from "../../stores/materiel/Emplacement.js";
import SelectEmplacement from "../materiel/SelectEmplacement.vue";
import SelectCouleur from "../materiel/SelectCouleur.vue";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const emplacementStore = useEmplacementStore();
await emplacementStore.fetchEmplacements();

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  statut: 1,
  est_etiquete: false,
  est_compartimentable: false,
  ...data,
});

const { closeModal } = useModalStore();
const save = async () => {
  const action =
    (form.id || 0) === 0 ? emplacementStore.addEmplacement : emplacementStore.updateEmplacement;
  const { ok } = await submit(() => action(form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un emplacement</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="form.designation"
        label="Désignation"
        :error="errors['designation']"
        class="mb-3"
      />
      <base-checkbox v-model="form.est_etiquete" label="Est etiqueté" class="mb-3" />
      <base-checkbox v-model="form.est_compartimentable" label="Est compartimenté" class="mb-3" />
      <base-checkbox v-model="form.statut" label="Actif" class="mb-3" />
      <select-emplacement
        v-model="form.parent_id"
        label="Emplacement parent"
        :emplacement-id-to-ignore="form.id"
        :emplacement-racine="true"
        :filtre="(e) => !!e.statut || e.id === form.parent_id"
        class="mb-3"
      />
      <select-couleur v-model="form.couleur_id" label="Couleur" class="mb-3" />
      <base-input
        v-model="form.remarque"
        label="Remarque"
        :error="errors['remarque']"
        class="mb-3"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
