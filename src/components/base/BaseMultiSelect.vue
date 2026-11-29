<script setup>
import { computed, useAttrs, useId } from "vue";

// class et style restent sur le conteneur (marges, colonnes) ; tous les autres attributs
// (name, @change, aria-*…) vont sur le <select>
defineOptions({ inheritAttrs: false });

const model = defineModel({ type: Array, default: () => [] });
const { error } = defineProps({
  label: { type: String, default: "" },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  // Format Laravel (tableau de messages), message seul, ou `true` pour marquer le champ
  // invalide sans message (message affiché sous un champ voisin). String avant Boolean :
  // sinon Vue convertit `error=""` en `true`.
  error: { type: [String, Array, Boolean], default: "" },
  baseOption: { type: String, default: "" },
  options: { type: Array, required: true },
  valueKey: { type: String, default: "id" },
  displayKey: { type: String, default: "designation" },
  formatter: { type: Function, default: null },
});

const messages = computed(() =>
  [error].flat().filter((message) => typeof message === "string" && message),
);
const invalid = computed(() => error === true || messages.value.length > 0);

const id = useAttrs().id ?? useId();
const errorId = `${id}-error`;
</script>

<template>
  <div class="mb-3" :class="$attrs.class" :style="$attrs.style">
    <label v-if="label" :for="id">{{ label }}</label>
    <select
      v-bind="{ ...$attrs, class: null, style: null }"
      :id="id"
      v-model="model"
      multiple
      :required="required"
      :disabled="disabled"
      class="form-select form-select-sm"
      :class="{ 'is-invalid': invalid }"
      :aria-invalid="invalid"
      :aria-describedby="messages.length ? errorId : undefined"
    >
      <option v-if="baseOption" :value="null">{{ baseOption }}</option>
      <option v-for="o in options" :key="o[valueKey]" :value="o[valueKey]">
        {{ formatter ? formatter(o) : o[displayKey] }}
      </option>
    </select>
    <div v-if="messages.length" :id="errorId" class="invalid-feedback">
      <div v-for="message in messages" :key="message">{{ message }}</div>
    </div>
  </div>
</template>
