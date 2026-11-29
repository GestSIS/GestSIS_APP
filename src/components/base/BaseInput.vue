<script setup>
import { useAttrs, useId } from "vue";

// class et style restent sur le conteneur (marges, colonnes) ; tous les autres attributs
// (type, disabled, readonly, required, placeholder, aria-*…) vont sur l'<input>
defineOptions({ inheritAttrs: false });

const model = defineModel({ type: [String, Number, Boolean] });
defineProps({
  label: { type: String, default: "" },
  error: { type: String, default: "" },
});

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
      class="form-control form-control-sm"
      :class="{ 'is-invalid': error }"
      :aria-invalid="!!error"
      :aria-describedby="error ? errorId : undefined"
    />
    <div v-if="error" :id="errorId" class="invalid-feedback">{{ error }}</div>
  </div>
</template>
