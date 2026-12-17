<script setup>
import { computed, ref, watchEffect } from "vue";
import FactureContenu from "../components/facturation/FactureContenu.vue";
import FactureEntete from "../components/facturation/FactureEntete.vue";
import FactureSuivi from "../components/facturation/FactureSuivi.vue";
import { useUniteStore } from "../stores/common/Unite.js";
import { useCompteStore } from "../stores/comptabilite/Compte.js";
import { useExerciceComptableStore } from "../stores/comptabilite/ExerciceComptable.js";
import { useFactureStore } from "../stores/facturation/Facture.js";
import { detailFacture, factureStatut } from "../tools/facturation.js";

const { id } = defineProps({
  id: {
    type: String,
    required: true,
  },
});

const compteStore = useCompteStore();
const exerciceComptableStore = useExerciceComptableStore();
const factureStore = useFactureStore();
const uniteStore = useUniteStore();

await Promise.all([
  compteStore.fetchComptes(),
  exerciceComptableStore.fetchExercicesComptables(),
  uniteStore.fetchUnites(),
]);
// La liste sert aux flèches précédent / suivant
watchEffect(() => factureStore.fetchFactures(exerciceComptableStore.activeId));

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await factureStore.fetchFacture(id);
  loading.value = false;
});

const computedData = computed(() => ({
  factures: factureStore.liste.map(detailFacture),
  facture: loading.value || !factureStore.active ? null : detailFacture(factureStore.active),
}));
</script>

<template>
  <div class="container-fluid">
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
      <base-breadcrumb :items="[{ label: 'Factures', to: { name: 'factures' } }]">
        {{ computedData.facture?.numero }}
      </base-breadcrumb>
      <div class="d-flex align-items-center gap-2">
        <template v-if="computedData.facture">
          <status-badge :status="factureStatut(computedData.facture.statut)" />
          <status-badge
            v-if="computedData.facture.joursRetard > 0"
            :status="{ label: 'Échéance dépassée', badgeClass: 'text-bg-danger' }"
          />
        </template>
        <record-navigation
          filter-id="factures"
          :items="computedData.factures"
          :current-id="id"
          date-key="numero"
          label="Facture"
        />
      </div>
    </div>
    <div v-if="computedData.facture === null" class="text-center my-4">
      <div class="spinner-border" role="status">
        <span class="visually-hidden">Chargement...</span>
      </div>
    </div>
    <template v-else>
      <facture-entete :facture="computedData.facture" />
      <div class="row">
        <div class="col-xl-5">
          <facture-suivi :facture="computedData.facture" />
        </div>
        <div class="col-xl-7">
          <facture-contenu :facture="computedData.facture" />
        </div>
      </div>
    </template>
  </div>
</template>
