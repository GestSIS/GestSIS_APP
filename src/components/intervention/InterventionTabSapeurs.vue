<script setup>
import { computed, ref } from "vue";
import { useHasPermission } from "../../composables/useHasPermission.js";
import permissions from "/src/composables/permissions.js";
import InterventionGroupe from "/src/components/intervention/InterventionGroupe.vue";
import InterventionPhase from "/src/components/intervention/InterventionPhase.vue";
import InterventionPresences from "/src/components/intervention/InterventionPresences.vue";
import TravauxLies from "/src/components/travail/TravauxLies.vue";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { INTERVENTION_STATUT } from "../../tools/intervention.js";

const interventionStore = useInterventionStore();

const { id } = defineProps({
  id: {
    type: String,
    required: true,
  },
});

const dismissedWarning = ref(false);

const dataInter = computed(() => interventionStore.active.data);

const hasEditPermission = useHasPermission(permissions.INTERVENTION.MODIFICATION);
</script>

<template>
  <div class="row">
    <div class="col-12 md:col-12">
      <div
        v-if="
          !dismissedWarning && dataInter.statut > INTERVENTION_STATUT.VALIDEE && hasEditPermission
        "
        class="alert theme-warning"
      >
        <div class="flex-grow-1">
          Intervention déjà imputée, impossible de modifier les présences.
        </div>
        <button
          aria-label="Fermer"
          type="button"
          class="btn-close"
          @click="dismissedWarning = true"
        ></button>
      </div>
    </div>
    <InterventionGroupe :id="id" />
    <InterventionPhase :id="id" />
    <InterventionPresences :id="id" />
    <TravauxLies genre="intervention" :id="id" :evenement="dataInter" />
  </div>
</template>
