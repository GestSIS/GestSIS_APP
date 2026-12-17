<script setup>
import { FACTURATION } from "../../tools/facturation.js";

// Facturé, offert ou pas sur la facture. Des boutons et non des radios : si l'enregistrement
// échoue, l'affichage reste celui de la valeur enregistrée.
defineProps({
  facturation: { type: Number, default: null },
  // Ce qui est facturé, pour les lecteurs d'écran
  label: { type: String, required: true },
  disabled: { type: Boolean, default: false },
});
const emit = defineEmits(["change"]);

const choix = [
  { value: FACTURATION.FACTURE, label: "Facturé", activeClass: "btn-success" },
  { value: FACTURATION.OFFERT, label: "Offert", activeClass: "btn-warning" },
  { value: null, label: "Non", activeClass: "btn-secondary" },
];
</script>

<template>
  <div class="btn-group btn-group-sm" role="group" :aria-label="`Facturation : ${label}`">
    <button
      v-for="c in choix"
      :key="c.label"
      type="button"
      class="btn"
      :class="c.value === facturation ? c.activeClass : 'btn-outline-secondary'"
      :aria-pressed="c.value === facturation"
      :disabled="disabled"
      @click="c.value !== facturation && emit('change', c.value)"
    >
      {{ c.label }}
    </button>
  </div>
</template>
