<script setup>
import { ref } from "vue";
import TagCouleur from "../materiel/TagCouleur.vue";
import { useCouleurStore } from "../../stores/materiel/Couleur";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const activeItem = ref({
  statut: true,
  ...data,
  fond: data?.fond?.slice(0, 7) ?? "#ffffff",
  texte: data?.texte?.slice(0, 7) ?? "#000000",
});

const couleurStore = useCouleurStore();

const { closeModal } = useModalStore();
const save = async () => {
  const { ok } = await submit(() =>
    ((activeItem.value.id || 0) === 0 ? couleurStore.addCouleur : couleurStore.updateCouleur)(
      activeItem.value,
    ),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <div>
    <div class="dialog-header">
      <h5 class="dialog-title">{{ activeItem.id ? "Modifier" : "Ajouter" }} une couleur</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="nom">Désignation</label>
        <input
          id="nom"
          v-model="activeItem.nom"
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['nom'] }"
        />
      </div>
      <div class="mb-5">
        <label for="texte">Texte</label>
        <input
          id="texte"
          v-model="activeItem.texte"
          type="color"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['texte'] }"
        />
      </div>
      <div class="mb-5">
        <label for="fond">Fond</label>
        <input
          id="fond"
          v-model="activeItem.fond"
          type="color"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['fond'] }"
        />
      </div>
      <base-checkbox v-model="activeItem.statut" class="mb-5" label="Actif" />
      <div class="mb-5">
        <label>Résultat</label>
        <div class="ms-3 mt-3">
          <tag-couleur :couleur="activeItem">{{ activeItem.nom }}</tag-couleur>
        </div>
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="button" class="btn-solid theme-primary" @click="save">
        {{ activeItem.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </div>
</template>
