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
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} un emplacement</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="designation">Désignation</label>
        <input
          id="designation"
          v-model="form.designation"
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['designation'] }"
        />
      </div>
      <base-checkbox v-model="form.est_etiquete" label="Est etiqueté" class="mb-5" />
      <base-checkbox v-model="form.est_compartimentable" label="Est compartimenté" class="mb-5" />
      <base-checkbox v-model="form.statut" label="Actif" class="mb-5" />
      <select-emplacement
        v-model="form.parent_id"
        label="Emplacement parent"
        :emplacement-id-to-ignore="form.id"
        :emplacement-racine="true"
        class="mb-5"
      />
      <select-couleur v-model="form.couleur_id" label="Couleur" class="mb-5" />
      <div class="mb-5">
        <label for="remarque">Remarque</label>
        <input
          id="remarque"
          v-model="form.remarque"
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['remarque'] }"
        />
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
