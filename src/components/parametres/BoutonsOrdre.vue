<script setup>
// Flèches pour déplacer un élément au-delà de son voisin de même parent ; `move` émet le `tri` visé.
defineProps({
  // `tri` du voisin, absent en début ou en fin de groupe
  triPrecedent: { type: Number, default: null },
  triSuivant: { type: Number, default: null },
  disabled: { type: Boolean, default: false },
});
defineEmits(["move"]);
</script>

<template>
  <button
    aria-label="Monter"
    :disabled="disabled || triPrecedent === null"
    type="button"
    class="btn btn-outline-primary border-0"
    @click="$emit('move', triPrecedent)"
  >
    <font-awesome-icon :icon="['fas', 'arrow-up']" />
  </button>
  <button
    aria-label="Descendre"
    :disabled="disabled || triSuivant === null"
    type="button"
    class="btn btn-outline-primary border-0"
    @click="$emit('move', triSuivant)"
  >
    <font-awesome-icon :icon="['fas', 'arrow-down']" />
  </button>
</template>
