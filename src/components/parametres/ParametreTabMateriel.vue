<script setup>
const links = [
  { texte: "Catégories et type de matériel", to: { name: "param-materiel-categorie" } },
  { texte: "Couleurs", to: { name: "param-materiel-couleur" } },
  { texte: "Emplacements", to: { name: "param-materiel-emplacement" } },
  { texte: "Hangars", to: { name: "param-materiel-hangar" } },
  { texte: "Batteries types", to: { name: "param-materiel-batterie-type" } },
  { texte: "Tuyau diamètres", to: { name: "param-materiel-tuyau-diametre" } },
  { texte: "Contrôles & Maintenances", to: { name: "param-materiel-controles" } },
];
</script>

<template>
  <div class="row">
    <div class="sm:col-12 xl:col-3">
      <base-card title="Paramètres matériel personnel">
        <template #default>
          <base-navigation-list :links="links" />
        </template>
      </base-card>
    </div>
    <div class="sm:col-12 xl:col-9">
      <suspense>
        <router-view />
        <template #fallback>Chargement...</template>
      </suspense>
    </div>
  </div>
</template>
