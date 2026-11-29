<script setup>
import { computed, useAttrs, useId, useTemplateRef } from "vue";

// class et style restent sur le conteneur (marges, colonnes) ; tous les autres attributs
// (type, name, autocomplete, aria-*…) vont sur l'<input>
defineOptions({ inheritAttrs: false });

const model = defineModel({ type: [String, Number, Boolean] });
const { error, size } = defineProps({
  label: { type: String, default: "" },
  placeholder: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  // Taille Bootstrap : "sm" (défaut), "" (normale) ou "lg"
  size: { type: String, default: "sm" },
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

const input = useTemplateRef("input");
const focus = () => {
  input.value.focus();
};

defineExpose({ focus });
</script>

<template>
  <div :class="$attrs.class" :style="$attrs.style">
    <label v-if="label || $slots.label" :for="id">
      <slot name="label">{{ label }}</slot>
    </label>
    <div
      :class="
        $slots.prepend || $slots['prepend-text'] || $slots.append || $slots['append-text']
          ? ['input-group has-validation', size && `input-group-${size}`]
          : null
      "
    >
      <slot name="prepend" />
      <span v-if="$slots['prepend-text']" class="input-group-text">
        <slot name="prepend-text" />
      </span>
      <input
        v-bind="{ ...$attrs, class: null, style: null }"
        :id="id"
        ref="input"
        v-model="model"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        class="form-control"
        :class="[size && `form-control-${size}`, { 'is-invalid': invalid }]"
        :aria-invalid="invalid"
        :aria-describedby="messages.length ? errorId : undefined"
      />
      <span v-if="$slots['append-text']" class="input-group-text">
        <slot name="append-text" />
      </span>
      <slot name="append" />
      <div v-if="messages.length" :id="errorId" class="invalid-feedback">
        <div v-for="message in messages" :key="message">{{ message }}</div>
      </div>
    </div>
  </div>
</template>
