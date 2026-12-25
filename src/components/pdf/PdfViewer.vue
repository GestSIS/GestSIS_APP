<script setup>
import { onUnmounted, ref, watch } from "vue";

const { pdfData } = defineProps({
  pdfData: {
    type: Object,
    default: null,
  },
});

const url = ref(null);
const revokeUrl = () => {
  if (url.value) {
    URL.revokeObjectURL(url.value);
  }
};

watch(
  () => pdfData,
  (data) => {
    revokeUrl();
    url.value = data ? URL.createObjectURL(new Blob([data], { type: "application/pdf" })) : null;
  },
  { immediate: true },
);
onUnmounted(revokeUrl);
</script>

<template>
  <!-- key : nouvel iframe à chaque PDF, vide tant qu'il n'y en a pas -->
  <iframe :key="url" :src="url" title="Aperçu du PDF" width="100%" height="800px"></iframe>
</template>
