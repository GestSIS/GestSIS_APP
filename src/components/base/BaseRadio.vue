<script setup>
import { ref } from "vue";

const model = defineModel({
  type: [Boolean, Number, String],
  default: undefined,
});

const { label, options, advancedLabel, buttonStyle, size, disabled, inline } = defineProps({
  // Désactive tout le groupe ; `option.disabled` désactive une seule option
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  label: { type: String, default: () => "" },
  // Chaque option : { value, label, disabled?, color? }. `color` (variante // Bootstrap : success, danger, warning, ...) et `disabled` ne sont utilisé // qu'en mode `buttonStyle`.
  options: { required: true, type: Array },
  advancedLabel: { type: Boolean, default: false },
  // Rendu en groupe de boutons Bootstrap (segment visuel façon iOS) plutôt
  // qu'en radios empilées classiques.
  buttonStyle: { type: Boolean, default: false },
  // Taille du groupe de boutons quand `buttonStyle` est actif (ex. "sm").
  size: { type: String, default: "" },
  // Radios côte à côte (form-check-inline) plutôt qu'empilées
  inline: { type: Boolean, default: false },
});

const generateQuickGuid = () => {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};

// Préfixe les id pour éviter les collisions quand plusieurs base-radio de ce
// composant partagent les mêmes valeurs d'options (ex. une ligne par sapeur
// dans un tableau) : un id dupliqué casse l'association <label for="">.
const uuid = ref(generateQuickGuid());
const optionId = (value) => `${uuid.value}-${value}`;

const splittedLabel = (label) => (label ?? "").split("\n");
</script>

<template>
  <!-- Radios classiques : le fieldset nomme le groupe (legend) pour les lecteurs d'écran -->
  <fieldset v-if="!buttonStyle">
    <legend v-if="label" class="fs-6 mb-0">{{ label }}</legend>
    <div
      v-for="option in options"
      :key="option.value"
      class="form-check"
      :class="{ 'form-check-inline': inline }"
    >
      <input
        :id="optionId(option.value)"
        v-model="model"
        class="form-check-input"
        type="radio"
        :name="uuid"
        :value="option.value"
        :disabled="disabled || option.disabled"
        :required="required"
      />
      <label v-if="!advancedLabel" class="form-check-label" :for="optionId(option.value)">
        {{ option.label }}
        <span class="badge pill-rounded bg-danger" v-if="option.badge">{{ option.badge }}</span>
      </label>
      <label v-else class="form-check-label" :for="optionId(option.value)">
        <template v-for="(l, i) in splittedLabel(option.label)" :key="i">
          {{ l }}<br v-if="i != splittedLabel(option.label).length - 1" />
        </template>
      </label>
    </div>
  </fieldset>
  <div
    v-else
    class="btn-group"
    :class="size ? `btn-group-${size}` : ''"
    role="group"
    :aria-label="label"
  >
    <template v-for="option in options" :key="option.value">
      <input
        :id="optionId(option.value)"
        v-model="model"
        type="radio"
        class="btn-check"
        autocomplete="off"
        :name="uuid"
        :value="option.value"
        :disabled="disabled || option.disabled"
        :required="required"
      />
      <label
        class="btn"
        :class="`btn-outline-${option.color || 'primary'}`"
        :for="optionId(option.value)"
      >
        {{ option.label }}
        <span class="badge pill-rounded bg-danger" v-if="option.badge">{{ option.badge }}</span>
      </label>
    </template>
  </div>
</template>
