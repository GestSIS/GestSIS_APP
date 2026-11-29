<script setup>
import { useAttrs, useId } from "vue";

// class et style restent sur le conteneur (marges, colonnes) ; tous les autres attributs
// (name, @change, aria-*…) vont sur l'<input>
defineOptions({ inheritAttrs: false });

// Tableau : plusieurs cases liées au même v-model, chacune avec sa `value`
const model = defineModel({ type: [Boolean, Number, Array] });
defineProps({
  label: { type: String, default: "" },
  // Interrupteur (form-switch) plutôt que case à cocher
  switch: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false },
  trueValue: { type: [Boolean, Number, String, Function], default: true },
  falseValue: { type: [Boolean, Number, String, Function], default: false },
});

const id = useAttrs().id ?? useId();
</script>

<template>
  <div
    class="form-check"
    :class="[{ 'form-switch': $props.switch }, $attrs.class]"
    :style="$attrs.style"
  >
    <input
      v-bind="{ ...$attrs, class: null, style: null }"
      :id="id"
      v-model="model"
      :disabled="disabled"
      :required="required"
      class="form-check-input"
      type="checkbox"
      :role="$props.switch ? 'switch' : undefined"
      :true-value="trueValue"
      :false-value="falseValue"
    />
    <label v-if="label || $slots.label" class="form-check-label" :for="id">
      <slot name="label">{{ label }}</slot>
    </label>
  </div>
</template>
