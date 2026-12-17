<script setup>
import { computed, ref, watchEffect } from "vue";
import FacturesActions from "./FacturesActions.vue";
import FacturesListe from "./FacturesListe.vue";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useFactureStore } from "../../stores/facturation/Facture.js";
import { detailFacture, factureStatutOptions } from "../../tools/facturation.js";

const compteStore = useCompteStore();
const exerciceComptableStore = useExerciceComptableStore();
const factureStore = useFactureStore();

await Promise.all([compteStore.fetchComptes(), exerciceComptableStore.fetchExercicesComptables()]);

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await factureStore.fetchFactures(exerciceComptableStore.activeId);
  loading.value = false;
});

const selectedId = ref(null);

const computedData = computed(() => {
  const factures = factureStore.liste.map(detailFacture);
  const compteIds = new Set(factures.map((f) => f.compte_id));

  return {
    factures,
    selected: factures.find((f) => f.id === selectedId.value),
    comptes: compteStore.liste.filter((c) => compteIds.has(c.id)),
  };
});
</script>

<template>
  <stateful-filter
    id="factures"
    v-slot="{ setFilter, filters, filteredData, canReset, reset }"
    :data="computedData.factures"
  >
    <div class="row">
      <div class="col-md-3">
        <factures-actions :facture="computedData.selected" />
      </div>
      <div class="col-md-6">
        <search aria-label="Filtres">
          <base-card title="Filtres">
            <template #body>
              <div class="row">
                <div class="col-md-6">
                  <base-select
                    class="mb-1"
                    :options="factureStatutOptions"
                    base-option="<Statut>"
                    aria-label="Statut"
                    :model-value="filters.statut"
                    @update:model-value="(value) => setFilter('statut', value)"
                  />
                </div>
                <div class="col-md-6">
                  <base-select
                    class="mb-1"
                    :options="computedData.comptes"
                    display-key="label"
                    base-option="<Compte>"
                    aria-label="Compte"
                    :model-value="filters.compte_id"
                    @update:model-value="(value) => setFilter('compte_id', value)"
                  />
                </div>
                <div v-if="canReset" class="col-md-6">
                  <button type="button" class="btn btn-sm btn-warning w-100" @click="reset">
                    Réinitialiser
                  </button>
                </div>
              </div>
            </template>
          </base-card>
        </search>
      </div>
    </div>
    <factures-liste
      :factures="filteredData"
      :loading="loading"
      @selected="(facture) => (selectedId = facture?.id)"
    />
  </stateful-filter>
</template>
