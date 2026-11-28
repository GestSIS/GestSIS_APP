<script setup>
import { computed, ref } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useEmplacementStore } from "../../stores/materiel/Emplacement.js";
import { useNotification } from "../../composables/useNotification.js";
import SelectEmplacement from "../materiel/SelectEmplacement.vue";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const emplacementStore = useEmplacementStore();
await emplacementStore.fetchEmplacements();

const parentIds = computed(() => new Set(emplacementStore.liste.map((e) => e.parent_id)));
const estCibleValide = (e) => e.statut && !parentIds.value.has(e.id);

const cibleId = ref(null);

const { closeModal } = useModalStore();
const awn = useNotification();
const { isSubmitting, submit } = useSubmit();
const dupliquer = async () => {
  const { ok, data: crees } = await submit(
    () => emplacementStore.dupliquerEnfants(data.id, cibleId.value),
    "Erreur lors de la duplication",
  );
  if (ok) {
    awn.success(`${crees.length} emplacement(s) dupliqué(s)`);
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="dupliquer">
    <div class="dialog-header">
      <h5 class="dialog-title">Dupliquer les emplacements enfants</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <p>
        Les sous-emplacements actifs de <strong>{{ data.designation }}</strong> seront copiés dans
        l'emplacement choisi, avec toute leur hiérarchie. Le matériel rangé et les véhicules ne sont
        pas copiés.
      </p>
      <select-emplacement
        v-model="cibleId"
        label="Emplacement de destination (actif, sans sous-emplacement)"
        :emplacement-id-to-ignore="data.id"
        :filtre="estCibleValide"
        required
      />
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal">Fermer</button>
      <button type="submit" class="btn-solid theme-primary" :disabled="!cibleId || isSubmitting">
        Dupliquer
      </button>
    </div>
  </form>
</template>
