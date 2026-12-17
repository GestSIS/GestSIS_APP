<script setup>
import ExerciceComptable from "../components/exercice_comptable/ExerciceComptable.vue";
import permissions from "../composables/permissions.js";
</script>

<template>
  <div class="container-fluid">
    <div class="d-flex flex-wrap justify-content-between">
      <base-breadcrumb>Facturation</base-breadcrumb>
      <exercice-comptable />
    </div>
    <base-navigation-tab
      :routes="[
        { to: { name: 'factures' }, texte: 'Factures' },
        {
          to: { name: 'factures-a-facturer' },
          texte: 'À facturer',
          permission: permissions.FACTURE.LECTURE,
        },
      ]"
    />
    <router-view />
  </div>
</template>
