<script setup>
import { computed, useAttrs, useId } from "vue";

// class et style restent sur le conteneur (marges, colonnes) ; tous les autres attributs
// (type, name, autocomplete, aria-*…) vont sur l'<input>
defineOptions({ inheritAttrs: false });

const model = defineModel({ type: [String, Number, Boolean] });
const { error } = defineProps({
  label: { type: String, default: "" },
  placeholder: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  // Format Laravel (tableau de messages) ou message seul
  error: { type: [String, Array], default: "" },
});

const messages = computed(() => [error].flat().filter(Boolean));

const id = useAttrs().id ?? useId();
const errorId = `${id}-error`;
</script>

<template>
  <div :class="$attrs.class" :style="$attrs.style">
    <label v-if="label || $slots.label" class="form-label" :for="id">
      <slot name="label">{{ label }}</slot>
    </label>
    <input
      v-bind="{ ...$attrs, class: null, style: null }"
      :id="id"
      v-model="model"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      :required="required"
      class="form-control form-control-sm"
      :class="{ 'is-invalid': messages.length }"
      :aria-invalid="messages.length > 0"
      :aria-describedby="messages.length ? errorId : undefined"
    />
    <div v-if="messages.length" :id="errorId" class="invalid-feedback">
      <div v-for="message in messages" :key="message">{{ message }}</div>
    </div>
  </div>
</template>
