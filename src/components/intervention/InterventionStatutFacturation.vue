<script setup>
import { computed, useTemplateRef } from "vue";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import {
  INTERVENTION_FACTURATION_STATUT,
  interventionFacturationStatut,
} from "../../tools/intervention.js";

const { intervention } = defineProps({
  intervention: {
    type: Object,
    required: true,
  },
});

const interventionStore = useInterventionStore();
const hasPermission = useHasPermission([
  permissions.INTERVENTION.VALIDATION,
  permissions.FACTURE.MODIFICATION,
]);

const { A_FACTURER, NON_FACTURE, FACTUREE } = INTERVENTION_FACTURATION_STATUT;
const computedData = computed(() => {
  const { label, badgeClass } = interventionFacturationStatut(intervention.statut_facturation);
  return {
    // Affiché à côté du statut de l'intervention, d'où la précision
    status: { label: `Facturation : ${label}`, badgeClass },
    // Une fois la facture émise, la décision ne change plus
    modifiable: hasPermission.value && intervention.statut_facturation !== FACTUREE,
    choix: [A_FACTURER, NON_FACTURE].map((statut) => ({
      statut,
      label: interventionFacturationStatut(statut).label,
      active: statut === intervention.statut_facturation,
    })),
  };
});

const dropdown = useTemplateRef("dropdown");
const { isSubmitting, submit } = useSubmit();
const choisir = (statut) => {
  dropdown.value.close();
  return submit(
    () => interventionStore.updateStatutFacturation(intervention.id, statut),
    "Erreur lors de l'enregistrement de la décision de facturer",
    "Décision enregistrée",
  );
};
</script>

<template>
  <base-dropdown
    v-if="computedData.modifiable"
    ref="dropdown"
    :title="computedData.status.label"
    :button-class="`badge rounded-pill border-0 ${computedData.status.badgeClass}`"
    menu-class="dropdown-menu-end"
  >
    <button
      v-for="c in computedData.choix"
      :key="c.statut"
      type="button"
      class="dropdown-item"
      :class="{ active: c.active }"
      :disabled="isSubmitting || c.active"
      @click="choisir(c.statut)"
    >
      {{ c.label }}
    </button>
  </base-dropdown>
  <status-badge v-else :status="computedData.status" />
</template>
