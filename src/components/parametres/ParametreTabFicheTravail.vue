<script setup>
import { useUniteStore } from "../../stores/common/Unite.js";
import { useTravailTypeStore } from "../../stores/travail/TravailType.js";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useEcritureCategorieStore } from "../../stores/comptabilite/EcritureCategorie.js";
import { ref } from "vue";
import ParametreTravailType from "./ParametreTravailType.vue";
const uniteStore = useUniteStore();
const travailTypeStore = useTravailTypeStore();
const compteStore = useCompteStore();
const ecritureCategorieStore = useEcritureCategorieStore();

const loadTravailTypes = travailTypeStore.fetchTravailTypes();
const loadUnites = uniteStore.fetchUnites();
const loadComptes = compteStore.fetchComptes();
const loadEcritureCategories = ecritureCategorieStore.fetchEcritureCategories();

await Promise.all([
  loadComptes,
  loadUnites,
  loadTravailTypes,
  loadEcritureCategories,
  loadTravailTypes,
]);
const tab = ref("type");

const links = [{ texte: "Travaux types", value: "type" }];
</script>

<template>
  <div class="row">
    <div class="sm:col-12 xl:col-3">
      <base-card title="Paramètres fiche travail">
        <template #default>
          <base-navigation-list v-model="tab" :links="links" />
        </template>
      </base-card>
    </div>
    <div class="sm:col-12 xl:col-9">
      <parametre-travail-type v-if="tab === 'type'" />
    </div>
  </div>
</template>
