<script setup>
import { computed } from "vue";
import FacturationChoix from "./FacturationChoix.vue";
import FacturationMontant from "./FacturationMontant.vue";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useInterventionFacturationStore } from "../../stores/facturation/InterventionFacturation.js";
import { useTarifGrilleStore } from "../../stores/facturation/TarifGrille.js";
import {
  FACTURATION,
  TARIF_SECTION,
  prixParUnite,
  tarifLabel,
  tarifsProposes,
} from "../../tools/facturation.js";
import { indexedData } from "../../tools/index.js";
import { INTERVENTION_STATUT } from "../../tools/intervention.js";

const { intervention, preparation } = defineProps({
  intervention: { type: Object, required: true },
  preparation: { type: Object, required: true },
});

const facturationStore = useInterventionFacturationStore();
const tarifGrilleStore = useTarifGrilleStore();
const uniteStore = useUniteStore();
const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);

// Une seule ligne : tout le personnel est facturé de la même façon
const computedData = computed(() => {
  const unites = indexedData(uniteStore.liste);
  const grille = tarifGrilleStore.liste.find((g) => g.id === preparation.tarif_grille_id);
  const ligne = facturationStore.lignes.find((l) => l.section === TARIF_SECTION.PERSONNEL);
  const coutEffectif = preparation.tarif_personnel_id === null;
  const hasPrix = ligne !== undefined && !coutEffectif;

  return {
    tarifs: tarifsProposes(grille, TARIF_SECTION.PERSONNEL, preparation.tarif_personnel_id).map(
      (t) => ({ id: t.id, designation: tarifLabel(t, unites) }),
    ),
    rows: [
      {
        id: "personnel",
        designation: ligne?.designation ?? "Personnel engagé",
        info: coutEffectif ? "Total effectif payé pour les présences" : "Heures des présences",
        quantite: hasPrix ? `${Number(ligne.quantite)} h` : "",
        prix: hasPrix ? prixParUnite(ligne.prix, unites[ligne.type_unite_id]) : "",
        montant: ligne?.total ?? null,
        inconnu: coutEffectif && intervention.statut < INTERVENTION_STATUT.IMPUTEE,
      },
    ],
  };
});

const fields = [
  { title: "Désignation", slot: "designation" },
  { title: "Tarif", slot: "tarif" },
  { title: "Quantité", key: "quantite", titleClass: "text-end", columnClass: "text-end" },
  { title: "Prix", key: "prix", titleClass: "text-end", columnClass: "text-end text-nowrap" },
  { title: "Facturation", slot: "facturation" },
  { title: "Montant", slot: "montant", titleClass: "text-end", columnClass: "text-end" },
];

const { submit } = useSubmit();
const updateTarif = (tarifId) =>
  submit(() =>
    facturationStore.updatePreparation({
      tarif_personnel_id: tarifId,
      facturation_personnel: preparation.facturation_personnel ?? FACTURATION.FACTURE,
    }),
  );
const updateFacturation = (facturation) =>
  submit(() => facturationStore.updatePreparation({ facturation_personnel: facturation }));
</script>

<template>
  <base-card title="Personnel">
    <template #header>
      <router-link :to="{ name: 'intervention-presence' }">Voir les présences</router-link>
    </template>
    <template #body-table>
      <base-table :data="computedData.rows" :fields="fields" :sortable="false" hide-download>
        <template #designation="{ rowData }">
          {{ rowData.designation }}
          <div class="small text-body-secondary">{{ rowData.info }}</div>
        </template>
        <template #tarif>
          <base-select
            :model-value="preparation.tarif_personnel_id"
            aria-label="Tarif du personnel"
            base-option="Coût effectif"
            :base-value="null"
            :options="computedData.tarifs"
            :disabled="!hasEditPermission"
            @update:model-value="updateTarif"
          />
        </template>
        <template #facturation>
          <facturation-choix
            :facturation="preparation.facturation_personnel"
            label="personnel"
            :disabled="!hasEditPermission"
            @change="updateFacturation"
          />
        </template>
        <template #montant="{ rowData }">
          <facturation-montant
            :facturation="preparation.facturation_personnel"
            :montant="rowData.montant"
            :inconnu="rowData.inconnu"
          />
        </template>
      </base-table>
    </template>
  </base-card>
</template>
