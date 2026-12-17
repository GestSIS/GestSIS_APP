<script setup>
import { computed } from "vue";
import FacturationMontant from "./FacturationMontant.vue";
import { useUniteStore } from "../../stores/common/Unite.js";
import { formatDate, formatNumber } from "../../tools/formatters.js";
import { indexedData } from "../../tools/index.js";

const { facture } = defineProps({
  facture: { type: Object, required: true },
});

const uniteStore = useUniteStore();

// Deux véhicules peuvent avoir le même nom, d'où les ids en plus du titre
const isMemeGroupe = (a, b) =>
  a.titre === b?.titre &&
  a.intervention_vehicule_id === b.intervention_vehicule_id &&
  a.intervention_materiel_id === b.intervention_materiel_id;

// Comme sur le PDF : les lignes d'un même véhicule, matériel ou tarif sont sous leur titre
const computedData = computed(() => {
  const unites = indexedData(uniteStore.liste);

  return facture.lignes.flatMap((l, index) => {
    const ligne = {
      ...l,
      isTitre: false,
      quantiteUnite:
        l.quantite === null
          ? ""
          : `${Number(l.quantite)} ${unites[l.type_unite_id]?.abreviation ?? ""}`,
      // Une information (`facturation` null) n'a pas de prix
      prixUnite: l.prix === null && l.facturation !== null ? "coût effectif" : formatNumber(l.prix),
    };
    return l.titre && !isMemeGroupe(l, facture.lignes[index - 1])
      ? [{ id: `titre-${l.id}`, isTitre: true, designation: l.titre }, ligne]
      : [ligne];
  });
});

const fields = [
  { title: "Désignation", slot: "designation" },
  {
    title: "Quantité",
    key: "quantiteUnite",
    titleClass: "text-end",
    columnClass: "text-end text-nowrap",
  },
  { title: "Prix", key: "prixUnite", titleClass: "text-end", columnClass: "text-end text-nowrap" },
  { title: "Montant CHF", slot: "montant", titleClass: "text-end", columnClass: "text-end" },
];
</script>

<template>
  <base-card title="Contenu">
    <template #body>
      <div class="d-flex flex-wrap justify-content-between gap-3">
        <div class="debiteur">{{ facture.debiteur }}</div>
        <div>
          Émise le {{ formatDate(facture.date_emission) }}
          <div v-if="facture.remarque" class="text-body-secondary">{{ facture.remarque }}</div>
        </div>
      </div>
    </template>
    <template #body-table>
      <base-table
        :data="computedData"
        :fields="fields"
        :sortable="false"
        :row-class="(row) => (row.isTitre ? 'table-light' : '')"
        hide-download
      >
        <template #designation="{ rowData }">
          <strong v-if="rowData.isTitre">{{ rowData.designation }}</strong>
          <div v-else :class="{ 'ps-3': rowData.titre }">
            {{ rowData.designation }}
            <div class="small text-body-secondary complement">{{ rowData.complement }}</div>
          </div>
        </template>
        <template #montant="{ rowData }">
          <facturation-montant
            v-if="!rowData.isTitre && rowData.facturation !== null"
            :facturation="rowData.facturation"
            :montant="rowData.total"
          />
        </template>
        <template #foot="{ colspan }">
          <tr>
            <th :colspan="colspan - 1" scope="row">Total CHF</th>
            <th class="text-end">{{ formatNumber(facture.total) }}</th>
          </tr>
        </template>
      </base-table>
    </template>
  </base-card>
</template>

<style scoped>
.debiteur,
.complement {
  white-space: pre-line;
}
</style>
