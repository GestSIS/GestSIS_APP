<script setup>
import { computed } from "vue";

const props = defineProps({
  type: { type: String, required: true },
});

const icons = import.meta.glob("../../assets/permis/*.svg", {
  query: "?raw",
  import: "default",
  eager: true,
});

const svg = computed(
  () => icons[`../../assets/permis/${props.type.toLowerCase().replace(" ", "_")}.svg`],
);
</script>

<template>
  <span v-if="svg" class="permis-icon" v-html="svg" />
</template>

<style scoped>
.permis-icon {
  display: inline-block;
  line-height: 0;
  vertical-align: middle;
}
</style>
