<script setup>
import { computed } from "vue";
import { useNotification } from "../composables/useNotification.js";

const notify = useNotification();

const types = {
  success: { title: "Succès", color: "success", icon: "check" },
  info: { title: "Information", color: "info", icon: "info-circle" },
  warning: { title: "Attention", color: "warning", icon: "triangle-exclamation" },
  alert: { title: "Erreur", color: "danger", icon: "triangle-exclamation" },
};

const computedData = computed(() =>
  notify.toasts.map((toast) => ({
    ...toast,
    ...types[toast.type],
    role: toast.type === "alert" ? "alert" : "status",
  })),
);
</script>

<template>
  <TransitionGroup tag="div" name="toast" class="toast-container position-fixed bottom-0 end-0 p-3">
    <div
      v-for="toast in computedData"
      :key="toast.id"
      class="toast show overflow-hidden"
      :class="`border-${toast.color}`"
      :role="toast.role"
      aria-atomic="true"
    >
      <div class="toast-header" :class="`text-bg-${toast.color}`">
        <font-awesome-icon :icon="['fas', toast.icon]" class="me-2" />
        <strong class="me-auto">{{ toast.title }}</strong>
        <button
          type="button"
          class="btn-close"
          aria-label="Fermer"
          @click="notify.remove(toast.id)"
        ></button>
      </div>
      <div class="toast-body">{{ toast.message }}</div>
      <div
        class="toast-progress"
        :class="`bg-${toast.color}`"
        :style="{ animationDuration: `${toast.duration}ms` }"
      ></div>
    </div>
  </TransitionGroup>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.3s;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
}

.toast-progress {
  height: 4px;
  transform-origin: left;
  animation: toast-progress linear forwards;
}
@keyframes toast-progress {
  to {
    transform: scaleX(0);
  }
}
</style>
