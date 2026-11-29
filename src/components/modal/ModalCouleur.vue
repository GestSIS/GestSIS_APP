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
    <div class="modal-header">
      <h5 class="modal-title">{{ activeItem.id ? "Modifier" : "Ajouter" }} une couleur</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="activeItem.nom"
        label="Désignation"
        :error="errors['nom']"
        class="mb-3"
      />
      <base-input
        v-model="activeItem.texte"
        label="Texte"
        type="color"
        :error="errors['texte']"
        class="mb-3"
      />
      <base-input
        v-model="activeItem.fond"
        label="Fond"
        type="color"
        :error="errors['fond']"
        class="mb-3"
      />
      <base-checkbox v-model="activeItem.statut" class="mb-3" label="Actif" />
      <div class="mb-3">
        <label>Résultat</label>
        <div class="ms-2 mt-2">
          <tag-couleur :couleur="activeItem">{{ activeItem.nom }}</tag-couleur>
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="button" class="btn btn-primary" @click="save">
        {{ activeItem.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </div>
</template>
