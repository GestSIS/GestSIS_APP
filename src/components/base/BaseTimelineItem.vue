<script setup>
defineProps({
  title: { type: String, required: true },
  // Déjà formatée (heure ou date)
  date: { type: String, default: "" },
  icon: { type: Array, required: true },
  badgeClass: { type: String, default: "bg-secondary" },
});

const emit = defineEmits(["click"]);
</script>

<template>
  <li class="timeline-item d-flex gap-3">
    <div class="d-flex flex-column align-items-center">
      <div class="rounded-circle text-white fs-4 lh-sm p-2" :class="badgeClass">
        <font-awesome-icon :icon="icon" />
      </div>
      <div class="timeline-line flex-grow-1 border-start border-3"></div>
    </div>
    <div class="flex-grow-1 border rounded shadow-sm p-2 mb-3" @click="emit('click')">
      <div class="d-flex justify-content-between gap-2">
        <h5>{{ title }}</h5>
        <small class="text-body-secondary text-nowrap">{{ date }}</small>
      </div>
      <div class="small">
        <slot></slot>
      </div>
    </div>
  </li>
</template>

<style scoped>
/* La ligne s'arrête à la dernière étape */
.timeline-item:last-child .timeline-line {
  display: none;
}
</style>
