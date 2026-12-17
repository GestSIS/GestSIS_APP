<script setup>
import { FACTURATION } from "../../tools/facturation.js";
import { formatNumber } from "../../tools/formatters.js";

defineProps({
  facturation: { type: Number, default: null },
  montant: { type: [Number, String], default: null },
  // Coût effectif d'une intervention pas encore imputée
  inconnu: { type: Boolean, default: false },
});
</script>

<template>
  <span v-if="facturation === null || montant === null" class="text-body-secondary">—</span>
  <span v-else-if="inconnu" class="text-body-secondary">connu à l'imputation</span>
  <template v-else-if="facturation === FACTURATION.OFFERT">
    <s class="text-body-secondary">{{ formatNumber(montant) }}</s>
    <span class="badge text-bg-warning ms-1">offert</span>
  </template>
  <template v-else>{{ formatNumber(montant) }}</template>
</template>
