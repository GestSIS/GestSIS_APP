<script setup>
const model = defineModel();
</script>

<template>
  <base-card title="Références professionnelles">
    <template #body>
      <div>
        <base-input v-model="model.profession" label="Profession" disabled class="mb-3" />
        <base-input v-model="model.employeur" label="Employeur" disabled class="mb-3" />
        <base-input v-model="model.lieu_de_travail" label="Lieu de travail" disabled class="mb-3" />
      </div>
    </template>
  </base-card>
</template>
