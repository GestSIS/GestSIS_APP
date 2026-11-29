<script setup>
const activeSapeur = defineModel();
</script>

<template>
  <base-card title="Informations bancaires">
    <template #body>
      <base-input v-model="activeSapeur.iban" label="IBAN" disabled class="mb-3" />
    </template>
  </base-card>
</template>
