<script setup>
import { computed, ref } from "vue";
import { useNotification } from "../../composables/useNotification.js";

import { useModalStore } from "../../stores/common/Modal.js";
import { useEmplacementStore } from "../../stores/materiel/Emplacement";
import { useMaterielTypeStore } from "../../stores/materiel/Type";
import { indexedData } from "../../tools/index.js";

import ArticleService from "../../services/materiel/ArticleService";
import ArticleCreation from "../materiel/ArticleCreation.vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useSubmit } from "../../composables/useSubmit.js";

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

const awn = useNotification();
const { isSubmitting, submit } = useSubmit();

const activeAttribution = ref({
  emplacement_id: data?.emplacementId ?? null,
  articles: [],
});

const materielTypeStore = useMaterielTypeStore();
const emplacementStore = useEmplacementStore();
const sapeurStore = useSapeurStore();

await Promise.all([
  materielTypeStore.fetchMaterielTypes(),
  emplacementStore.fetchEmplacements(),
  sapeurStore.fetchSapeurs(),
]);

const indexedTypes = computed(() => indexedData(materielTypeStore.liste));

const { closeModal } = useModalStore();
const save = async () => {
  if (!activeAttribution.value.emplacement_id) {
    awn.warning("Veuillez sélectionner un emplacement");
    return;
  }

  // Création du matériel : un article qui est lui-même un emplacement (ex: véhicule)
  // n'est pas rangé dans l'emplacement ciblé par ce formulaire, il garde son propre
  // emplacement (saisi ligne par ligne dans article-creation). Pour les autres, la
  // clé `emplacement` de la ligne n'a pas de sens ici et n'est pas transmise.
  const articles = activeAttribution.value.articles.map(({ emplacement, ...a }) =>
    indexedTypes.value[a.materiel_type_id]?.est_emplacement
      ? { ...a, emplacement, emplacement_id: null, sapeur_id: null }
      : { ...a, emplacement_id: activeAttribution.value.emplacement_id, sapeur_id: null },
  );
  const { ok } = await submit(
    () => ArticleService.creerArticles(articles),
    "Erreur lors de l'ajout du matériel",
  );
  if (ok) {
    callback();
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="dialog-header">
      <h5 class="dialog-title">Ajouter du matériel</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <div class="row">
        <div class="md:col-12">
          <article-creation
            v-model="activeAttribution.articles"
            :article-types="materielTypeStore.liste"
          />
        </div>
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        Ajouter
      </button>
    </div>
  </form>
</template>
