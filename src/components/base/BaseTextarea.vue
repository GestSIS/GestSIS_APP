<script setup>
import { computed, useAttrs, useId } from "vue";

// class et style restent sur le conteneur (marges, colonnes) ; tous les autres attributs
// (rows, maxlength, name, aria-*…) vont sur le <textarea>
defineOptions({ inheritAttrs: false });

const model = defineModel({ type: [String, Number] });
const { error } = defineProps({
  label: { type: String, default: "" },
  placeholder: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  // Format Laravel (tableau de messages), message seul, ou `true` pour marquer le champ
  // invalide sans message (message affiché sous un champ voisin). String avant Boolean :
  // sinon Vue convertit `error=""` en `true`.
  error: { type: [String, Array, Boolean], default: "" },
});

const messages = computed(() =>
  [error].flat().filter((message) => typeof message === "string" && message),
);
const invalid = computed(() => error === true || messages.value.length > 0);

const id = useAttrs().id ?? useId();
const errorId = `${id}-error`;
</script>

<template>
  <div :class="$attrs.class" :style="$attrs.style">
    <label v-if="label || $slots.label" :for="id">
      <slot name="label">{{ label }}</slot>
    </label>
    <textarea
      v-bind="{ ...$attrs, class: null, style: null }"
      :id="id"
      v-model="model"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      :required="required"
      class="form-control form-control-sm"
      :class="{ 'is-invalid': invalid }"
      :aria-invalid="invalid"
      :aria-describedby="messages.length ? errorId : undefined"
    ></textarea>
    <div v-if="messages.length" :id="errorId" class="invalid-feedback">
      <div v-for="message in messages" :key="message">{{ message }}</div>
    </div>
  </div>
</template>
