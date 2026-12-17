<script setup>
import { computed, ref, watchEffect } from "vue";
import FactureResume from "../facturation/FactureResume.vue";
import PreparationDebut from "../facturation/PreparationDebut.vue";
import PreparationEntete from "../facturation/PreparationEntete.vue";
import PreparationForfait from "../facturation/PreparationForfait.vue";
import PreparationPersonnel from "../facturation/PreparationPersonnel.vue";
import PreparationPositions from "../facturation/PreparationPositions.vue";
import PreparationMateriel from "../facturation/PreparationMateriel.vue";
import PreparationRecapitulatif from "../facturation/PreparationRecapitulatif.vue";
import PreparationTravaux from "../facturation/PreparationTravaux.vue";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useInterventionFacturationStore } from "../../stores/facturation/InterventionFacturation.js";
import { useTarifGrilleStore } from "../../stores/facturation/TarifGrille.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useVehiculeStore } from "../../stores/intervention/Vehicule.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { INTERVENTION_FACTURATION_STATUT } from "../../tools/intervention.js";

const { id } = defineProps({
  id: {
    type: String,
    required: true,
  },
});

const facturationStore = useInterventionFacturationStore();
const interventionStore = useInterventionStore();
const compteStore = useCompteStore();
const sapeurStore = useSapeurStore();
const tarifGrilleStore = useTarifGrilleStore();
const uniteStore = useUniteStore();
const vehiculeStore = useVehiculeStore();

const loadParams = Promise.all([
  compteStore.fetchComptes(),
  sapeurStore.fetchSapeurs(),
  tarifGrilleStore.fetchGrilles(),
  uniteStore.fetchUnites(),
  vehiculeStore.fetchVehicules(),
]);

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await Promise.all([
    loadParams,
    interventionStore.fetchIntervention(id),
    facturationStore.fetchFacturation(id),
  ]);
  loading.value = false;
});

const computedData = computed(() => {
  const { preparation, facture } = facturationStore;
  const intervention = interventionStore.active.data;
  const isPreparation =
    intervention.statut_facturation === INTERVENTION_FACTURATION_STATUT.A_FACTURER &&
    preparation !== null;

  return {
    intervention,
    preparation,
    facture,
    vue: facture !== null ? "facture" : isPreparation ? "preparation" : "debut",
  };
});
</script>

<template>
  <div v-if="loading" class="text-center my-4">
    <div class="spinner-border" role="status">
      <span class="visually-hidden">Chargement...</span>
    </div>
  </div>
  <facture-resume v-else-if="computedData.vue === 'facture'" :facture="computedData.facture" />
  <preparation-debut
    v-else-if="computedData.vue === 'debut'"
    :intervention="computedData.intervention"
  />
  <div v-else class="row">
    <div class="col-xl-9">
      <preparation-entete
        :intervention="computedData.intervention"
        :preparation="computedData.preparation"
      />
      <preparation-forfait
        v-if="computedData.preparation.forfait"
        :preparation="computedData.preparation"
      />
      <template v-else>
        <preparation-personnel
          :intervention="computedData.intervention"
          :preparation="computedData.preparation"
        />
        <preparation-materiel :preparation="computedData.preparation" />
        <preparation-travaux
          :intervention="computedData.intervention"
          :preparation="computedData.preparation"
        />
        <preparation-positions :preparation="computedData.preparation" />
      </template>
    </div>
    <div class="col-xl-3">
      <preparation-recapitulatif
        :intervention="computedData.intervention"
        :preparation="computedData.preparation"
        class="recapitulatif"
      />
    </div>
  </div>
</template>

<style scoped>
/* Sans le z-index de sticky-top, qui passerait devant le menu du statut en haut à droite */
.recapitulatif {
  position: sticky;
  top: 1rem;
}
</style>
