<script setup>
import { onMounted, onUnmounted, ref, useTemplateRef } from "vue";

defineProps({
  tag: { type: String, default: "div" },
  title: { type: String, default: "" },
  buttonClass: { type: [String, Array, Object], default: "" },
  menuClass: { type: [String, Array, Object], default: "" },
  caret: { type: Boolean, default: true },
});

const isOpen = ref(false);
const root = useTemplateRef("root");

const close = () => (isOpen.value = false);
const open = () => (isOpen.value = true);
const trigger = () => (isOpen.value = !isOpen.value);

// Ferme le menu au clic à l'extérieur ou sur Échap
const onDocumentClick = (event) => {
  if (!root.value?.contains(event.target)) close();
};
const onKeydown = (event) => {
  if (event.key === "Escape") close();
};
// Un clic sur un élément du menu le referme
const onMenuClick = (event) => {
  if (event.target.closest(".menu-item")) close();
};

onMounted(() => {
  document.addEventListener("click", onDocumentClick);
  document.addEventListener("keydown", onKeydown);
});
onUnmounted(() => {
  document.removeEventListener("click", onDocumentClick);
  document.removeEventListener("keydown", onKeydown);
});

defineExpose({ close, open, trigger });
</script>

<template>
  <component :is="tag" ref="root" class="position-relative">
    <button
      type="button"
      :class="buttonClass"
      aria-haspopup="menu"
      :aria-expanded="isOpen"
      @click="trigger"
    >
      <slot name="title">{{ title }}</slot>
      <font-awesome-icon
        v-if="caret"
        :icon="['fas', 'angle-down']"
        class="dropdown-caret"
        :class="{ open: isOpen }"
      />
    </button>
    <div class="menu" :class="[{ show: isOpen }, menuClass]" role="menu" @click="onMenuClick">
      <slot></slot>
    </div>
  </component>
</template>

<style scoped>
.menu {
  top: 100%;
  margin-top: 0.25rem;
}
.menu-end {
  right: 0;
  left: auto;
  transform-origin: top right;
}
.dropdown-caret {
  margin-inline-start: 0.25rem;
  font-size: 0.75em;
  transition: transform 0.15s;
}
.dropdown-caret.open {
  transform: rotate(180deg);
}
</style>
