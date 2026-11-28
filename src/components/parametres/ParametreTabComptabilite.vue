<script setup>
import { useUniteStore } from "../../stores/common/Unite.js";
import { useFonctionStore } from "../../stores/sapeur/Fonction.js";
import { useAvsParamStore } from "../../stores/comptabilite/AvsParam.js";
import { usePhaseTypeStore } from "../../stores/intervention/PhaseType.js";
import { useAmendeStore } from "../../stores/comptabilite/Amende.js";
import { useImputationStore } from "../../stores/comptabilite/Imputation.js";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useEcritureCategorieStore } from "../../stores/comptabilite/EcritureCategorie.js";

const uniteStore = useUniteStore();
const fonctionStore = useFonctionStore();
const avsParamStore = useAvsParamStore();
const phaseTypeStore = usePhaseTypeStore();
const amendeStore = useAmendeStore();
const imputationStore = useImputationStore();
const compteStore = useCompteStore();
const ecritureCategorieStore = useEcritureCategorieStore();

const loadAmendes = amendeStore.fetchAmendes();
const loadFraisIndemnites = imputationStore.fetchFraisIndemnitesTypes();
const loadFonctions = fonctionStore.fetchFonctions();
const loadComptes = compteStore.fetchComptes();
const loadUnites = uniteStore.fetchUnites();
const loadCategories = ecritureCategorieStore.fetchEcritureCategories();
const loadAvsParams = avsParamStore.fetchParams();
const loadPhases = phaseTypeStore.fetchPhaseTypes();

await Promise.all([
  loadAmendes,
  loadFraisIndemnites,
  loadFonctions,
  loadComptes,
  loadUnites,
  loadCategories,
  loadAvsParams,
  loadPhases,
]);

const links = [
  { texte: "Compte", to: { name: "param-comptabilite-compte" } },
  { texte: "Catégories comptables", to: { name: "param-comptabilite-categorie" } },
  { texte: "Imputation exercice & séance", to: { name: "param-comptabilite-indemnite-exercice" } },
  { texte: "Imputation intervention", to: { name: "param-comptabilite-indemnite-intervention" } },
  { texte: "Imputation cours", to: { name: "param-comptabilite-indemnite-cours" } },
  { texte: "Frais & indemnité annuel", to: { name: "param-comptabilite-indemnite-frais-annuel" } },
  { texte: "Côtisations sociales", to: { name: "param-comptabilite-cotisations" } },
  { texte: "Amende", to: { name: "param-comptabilite-amende" } },
];
</script>

<template>
  <div class="row">
    <div class="sm:col-12 xl:col-3">
      <base-card title="Paramètres comptabilité">
        <template #default>
          <base-navigation-list :links="links" />
        </template>
      </base-card>
    </div>
    <div class="sm:col-12 xl:col-9">
      <router-view />
    </div>
  </div>
</template>
