<script setup>
// Fil d'Ariane : « Accueil » puis les liens donnés, et l'élément courant dans le slot.
const { items } = defineProps({
  // [{ label: "Exercices", to: { name: "exercices" } }]
  items: {
    type: Array,
    default: () => [],
  },
});
</script>

<template>
  <nav aria-label="breadcrumb">
    <ol class="breadcrumb m-5">
      <li class="breadcrumb-item">
        <router-link class="breadcrumb-link" :to="{ name: 'accueil' }">Accueil</router-link>
      </li>
      <template v-for="item in items" :key="item.label">
        <li class="breadcrumb-divider" aria-hidden="true"></li>
        <li class="breadcrumb-item">
          <router-link class="breadcrumb-link" :to="item.to">{{ item.label }}</router-link>
        </li>
      </template>
      <li class="breadcrumb-divider" aria-hidden="true"></li>
      <li class="breadcrumb-item active" aria-current="page">
        <span class="breadcrumb-link active"><slot /></span>
      </li>
    </ol>
  </nav>
</template>
