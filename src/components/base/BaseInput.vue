<script setup>
import { computed, useAttrs, useId } from "vue";

// Les attributs (aria-*, placeholder, readonly, required…) vont sur l'<input> ; seuls
// class et style restent sur le conteneur (marges, largeur)
defineOptions({ inheritAttrs: false });

const model = defineModel({
  type: [String, Number, Boolean],
  default: undefined,
});
const { label, error, type } = defineProps({
  type: {
    type: String,
    default: "text",
  },
  label: {
    type: String,
    default: "",
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  readonly: {
    type: Boolean,
    default: false,
  },
  error: {
    type: String,
    default: "",
  },
});

const attrs = useAttrs();
const inputAttrs = computed(() => {
  // eslint-disable-next-line no-unused-vars
  const { class: _class, style: _style, ...rest } = attrs;
  return rest;
});
const id = attrs.id ?? useId();
const errorId = `${id}-error`;
</script>

<template>
  <div :class="$attrs.class" :style="$attrs.style">
    <label v-if="label" class="form-label" :for="id">
      {{ label }}
    </label>
    <input
      v-bind="inputAttrs"
      :id="id"
      v-model="model"
      :disabled="disabled"
      :readonly="readonly"
      class="form-control form-control-sm"
      :class="{ 'is-invalid': error }"
      :type="type"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="
        [error && errorId, inputAttrs['aria-describedby']].filter(Boolean).join(' ') || undefined
      "
    />
    <div v-if="error" :id="errorId" class="invalid-feedback">{{ error }}</div>
  </div>
</template>
