<script setup>
// Navigation verticale (menus de paramètres) : un lien `to` navigue via le router,
// sinon `value` sélectionne un onglet local via v-model.
defineProps({
  links: { type: Array, required: true },
});

const model = defineModel({ type: String, default: "" });
</script>

<template>
  <nav class="nav flex-column p-2">
    <template v-for="link in links" :key="link.texte">
      <router-link v-if="link.to" :to="link.to" class="nav-link" active-class="active">
        {{ link.texte }}
      </router-link>
      <button
        v-else
        type="button"
        class="nav-link"
        :class="{ active: model === link.value }"
        :aria-current="model === link.value ? 'true' : undefined"
        @click="model = link.value"
      >
        {{ link.texte }}
      </button>
    </template>
  </nav>
</template>

<style scoped>
.nav {
  --nav-link-justify: flex-start;
  /* Élément actif plein en couleur primaire, comme les nav-pills de Bootstrap 5 */
  --nav-link-active-color: var(--primary-contrast);
  --nav-link-active-bg: var(--primary-bg);
}
.nav-link {
  white-space: normal;
  text-align: start;
}
</style>
