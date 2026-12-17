<script setup>
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useEcritureCategorieStore } from "../../stores/comptabilite/EcritureCategorie.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useFacturationParamStore } from "../../stores/facturation/FacturationParam.js";
import { useTarifGrilleStore } from "../../stores/facturation/TarifGrille.js";

await Promise.all([
  useCompteStore().fetchComptes(),
  useEcritureCategorieStore().fetchEcritureCategories(),
  useUniteStore().fetchUnites(),
  useFacturationParamStore().fetchParams(),
  useTarifGrilleStore().fetchGrilles(),
]);
</script>

<template>
  <div class="row">
    <div class="col-sm-12 col-xl-3">
      <base-card title="Paramètres facturation">
        <template #default>
          <nav class="nav flex-column nav-pills" role="tablist" aria-orientation="vertical">
            <router-link
              class="nav-link"
              active-class="active"
              role="tab"
              :to="{ name: 'param-facturation-general' }"
              >Général</router-link
            >
            <router-link
              class="nav-link"
              active-class="active"
              role="tab"
              :to="{ name: 'param-facturation-tarif' }"
              >Tarifs</router-link
            >
          </nav>
        </template>
      </base-card>
    </div>
    <div class="col-sm-12 col-xl-9">
      <router-view />
    </div>
  </div>
</template>
