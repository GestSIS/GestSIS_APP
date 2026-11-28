<script setup>
import permissions from "../composables/permissions.js";
import ExerciceComptable from "/src/components/exercice_comptable/ExerciceComptable.vue";

const routes = [
  { to: { name: "stat-dashboard" }, texte: "Résumé" },
  {
    to: { name: "stat-sapeur" },
    texte: "Sapeur",
    permission: permissions.SAPEUR.LECTURE,
  },
  {
    to: { name: "stat-exercice-simple" },
    texte: "Exercice",
    permission: permissions.EXERCICE.PRESENCE,
  },
  {
    to: { name: "stat-exercice-presence" },
    texte: "Présences exercices",
    permission: permissions.EXERCICE.PRESENCE,
  },
  {
    to: { name: "stat-intervention" },
    texte: "Intervention",
    permission: permissions.INTERVENTION.MODIFICATION,
  },
  {
    to: { name: "stat-intervention-presence" },
    texte: "Présences interventions",
    permission: permissions.INTERVENTION.LECTURE,
  },
  {
    to: { name: "stat-comptabilite" },
    texte: "Comptabilité",
    permission: permissions.COMPTABILITE.LECTURE,
  },
];
</script>

<template>
  <div class="container-fluid">
    <div class="row">
      <div class="sm:col-6">
        <nav aria-label="breadcrumb">
          <ol class="breadcrumb m-5">
            <li class="breadcrumb-item">
              <router-link class="breadcrumb-link" :to="{ name: 'accueil' }">Accueil</router-link>
            </li>
            <li class="breadcrumb-divider" aria-hidden="true"></li>
            <li class="breadcrumb-item active" aria-current="page">
              <span class="breadcrumb-link active">Statistique</span>
            </li>
          </ol>
        </nav>
      </div>
      <div class="sm:col-6 d-flex justify-content-end">
        <exercice-comptable />
      </div>
    </div>
    <div class="row">
      <div class="md:col-12">
        <base-navigation-tab :routes="routes" />
      </div>
    </div>
    <router-view />
  </div>
</template>

<style>
.m-td-0 > td {
  padding: 0 !important;
}
</style>
