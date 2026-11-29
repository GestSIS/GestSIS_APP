<script setup>
import { computed, useAttrs, useId, useTemplateRef } from "vue";

// class et style restent sur le conteneur (marges, colonnes) ; tous les autres attributs
// (name, @change, aria-*…) vont sur le <select>
defineOptions({ inheritAttrs: false });

const { placeholder, error } = defineProps({
  label: { type: String, default: "" },
  placeholder: { type: String, default: "" },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  // Format Laravel (tableau de messages) ou message seul
  error: { type: [String, Array], default: "" },
  baseOption: { type: String, default: "" },
  baseValue: { type: [String, Number], default: undefined },
  options: { type: Array, required: true },
  valueKey: { type: String, default: "id" },
  displayKey: { type: String, default: "designation" },
  formatter: { type: Function, default: null },
});
const model = defineModel();
if (placeholder != "" && !model.value) {
  model.value = "";
}

const messages = computed(() => [error].flat().filter(Boolean));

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
    <label v-if="label" :for="id">{{ label }}</label>
    <select
      v-bind="{ ...$attrs, class: null, style: null }"
      :id="id"
      ref="input"
      v-model="model"
      :required="required"
      :disabled="disabled"
      class="form-select form-select-sm"
      :class="{ 'is-invalid': messages.length }"
      :aria-invalid="messages.length > 0"
      :aria-describedby="messages.length ? errorId : undefined"
    >
      <option v-if="placeholder !== ''" value="" disabled hidden>
        {{ placeholder }}
      </option>
      <option v-if="baseOption" :value="baseValue">{{ baseOption }}</option>
      <option v-for="o in options" :key="o[valueKey]" :value="o[valueKey]">
        {{ formatter ? formatter(o) : o[displayKey] }}
      </option>
    </select>
    <div v-if="messages.length" :id="errorId" class="invalid-feedback">
      <div v-for="message in messages" :key="message">{{ message }}</div>
    </div>
  </div>
</template>

<style scoped>
select,
option {
  cursor: pointer;
}
</style>
