<script setup>
import { ref } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useMaterielCategorieStore } from "../../stores/materiel/Categorie";
import { useModalStore } from "../../stores/common/Modal.js";
import SelectCategorie from "../materiel/SelectCategorie.vue";
import SelectCouleur from "../materiel/SelectCouleur.vue";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const activeItem = ref({
  couleur_id: null,
  parent_id: null,
  ...data,
});

const categorieStore = useMaterielCategorieStore();

const { closeModal } = useModalStore();

const awn = useNotification();
const save = async () => {
  if (activeItem.value.couleur_id == null) {
    awn.alert("Veuillez sélectionnez une couleur");
    return;
  }
  const action =
    (activeItem.value.id || 0) === 0
      ? categorieStore.addMaterielCategorie
      : categorieStore.updateMaterielCategorie;
  const { ok } = await submit(() => action(activeItem.value));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="dialog-header">
      <h5 class="dialog-title">{{ activeItem.id ? "Modifier" : "Ajouter" }} une catégorie</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="designation">Désignation</label>
        <input
          id="designation"
          v-model="activeItem.designation"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['designation'] }"
        />
      </div>
      <!-- TODO: Migrer base-select afin de permettre la customization du contenu -->
      <select-categorie
        v-model="activeItem.parent_id"
        label="Catégorie parente"
        :categorie-id-to-ignore="activeItem.id"
        class="mb-5"
      />
      <select-couleur v-model="activeItem.couleur_id" label="Couleur" class="mb-5" />
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        {{ activeItem.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
