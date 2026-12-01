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

const notify = useNotification();
const save = async () => {
  if (activeItem.value.couleur_id == null) {
    notify.alert("Veuillez sélectionnez une couleur");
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
    <div class="modal-header">
      <h5 class="modal-title">{{ activeItem.id ? "Modifier" : "Ajouter" }} une catégorie</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="activeItem.designation"
        label="Désignation"
        required
        :error="errors['designation']"
        class="mb-3"
      />
      <!-- TODO: Migrer base-select afin de permettre la customization du contenu -->
      <select-categorie
        v-model="activeItem.parent_id"
        label="Catégorie parente"
        :categorie-id-to-ignore="activeItem.id"
        class="mb-3"
      />
      <select-couleur v-model="activeItem.couleur_id" label="Couleur" class="mb-3" />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ activeItem.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
