<script setup>
import { reactive } from "vue";
import { useMaterielCategorieStore } from "../../stores/materiel/Categorie";
import { useSubmit } from "../../composables/useSubmit.js";
import SelectCategorie from "./SelectCategorie.vue";
import SelectCouleur from "./SelectCouleur.vue";

// Création d'une catégorie à l'intérieur d'un autre formulaire : pas de <form> ici,
// et le formulaire parent doit bloquer son propre envoi tant que ce bloc est ouvert.
const emit = defineEmits(["created", "cancel"]);

const categorieStore = useMaterielCategorieStore();
const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({ designation: "", parent_id: null, couleur_id: null });

const save = async () => {
  const { ok, data } = await submit(
    () => categorieStore.addMaterielCategorie(form),
    "Erreur lors de la création de la catégorie",
    "Catégorie créée.",
  );
  if (ok) {
    emit("created", data.id);
  }
};
</script>

<template>
  <fieldset class="border rounded p-3">
    <legend class="float-none w-auto px-2 fs-6 mb-0">Nouvelle catégorie</legend>
    <base-input
      v-model="form.designation"
      label="Désignation de la catégorie"
      required
      :error="errors['designation']"
      class="mb-3"
    />
    <select-categorie
      v-model="form.parent_id"
      label="Catégorie parente"
      :error="errors['parent_id']"
      class="mb-3"
    />
    <select-couleur v-model="form.couleur_id" label="Couleur" class="mb-3" />
    <button
      type="button"
      class="btn btn-sm btn-primary me-2"
      :disabled="isSubmitting || form.designation.trim() === '' || form.couleur_id == null"
      @click="save"
    >
      Créer la catégorie
    </button>
    <button type="button" class="btn btn-sm btn-secondary" @click="emit('cancel')">Annuler</button>
  </fieldset>
</template>
