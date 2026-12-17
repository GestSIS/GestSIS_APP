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
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import {
  FACTURATION,
  TARIF_SECTION,
  UNITE,
  tarifLabel,
  tarifsProposes,
} from "../../tools/facturation.js";
import { indexedData } from "../../tools/index.js";
import { INTERVENTION_STATUT } from "../../tools/intervention.js";
import { TRAVAIL_STATUT, travailStatut } from "../../tools/travail.js";

const { intervention, preparation } = defineProps({
  intervention: { type: Object, required: true },
  preparation: { type: Object, required: true },
});

const facturationStore = useInterventionFacturationStore();
const sapeurStore = useSapeurStore();
const tarifGrilleStore = useTarifGrilleStore();
const uniteStore = useUniteStore();
const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);

const computedData = computed(() => {
  const unites = indexedData(uniteStore.liste);
  const sapeurs = indexedData(sapeurStore.liste);
  const grille = tarifGrilleStore.liste.find((g) => g.id === preparation.tarif_grille_id);

  return facturationStore.travaux
    .filter((t) => t.statut !== TRAVAIL_STATUT.REFUSE)
    .map((t) => {
      const uniteId = t.travail_type.type_unite_id;
      return {
        ...t,
        type: t.travail_type.designation,
        sapeur: sapeurs[t.sapeur_id]?.nom_prenom,
        quantiteUnite: `${Number(t.quantite)} ${unites[uniteId]?.abreviation ?? ""}`,
        // La quantité de la fiche est dans l'unité de son type de travail
        tarifs: tarifsProposes(grille, TARIF_SECTION.TRAVAIL, t.tarif_id)
          .filter((tarif) => [UNITE.FORFAIT, uniteId].includes(tarif.composantes[0]?.type_unite_id))
          .map((tarif) => ({ id: tarif.id, designation: tarifLabel(tarif, unites) })),
        montant: facturationStore.lignes.find((l) => l.travail_id === t.id)?.total ?? null,
        inconnu: t.tarif_id === null && intervention.statut < INTERVENTION_STATUT.IMPUTEE,
      };
    });
});

const fields = [
  { title: "Travail", key: "type" },
  { title: "Sapeur", key: "sapeur" },
  { title: "Statut", key: "statut", slot: "statut" },
  {
    title: "Quantité",
    key: "quantiteUnite",
    titleClass: "text-end",
    columnClass: "text-end text-nowrap",
  },
  { title: "Tarif", slot: "tarif" },
  { title: "Facturation", slot: "facturation" },
  { title: "Montant", slot: "montant", titleClass: "text-end", columnClass: "text-end" },
];

const { submit } = useSubmit();
const updateTarif = ({ id, facturation }, tarifId) =>
  submit(() =>
    facturationStore.updateTravail(id, {
      tarif_id: tarifId,
      facturation: facturation ?? FACTURATION.FACTURE,
    }),
  );
const updateFacturation = ({ id }, facturation) =>
  submit(() => facturationStore.updateTravail(id, { facturation }));
</script>

<template>
  <base-card title="Travaux internes">
    <template #header>
      <router-link :to="{ name: 'intervention-presence' }">Voir les fiches de travail</router-link>
    </template>
    <template #body-table>
      <base-table
        :data="computedData"
        :fields="fields"
        :sortable="false"
        hide-download
        no-data="Aucune fiche de travail liée à cette intervention"
      >
        <template #statut="{ value }">
          <status-badge :status="travailStatut(value)" />
        </template>
        <template #tarif="{ rowData }">
          <base-select
            :model-value="rowData.tarif_id"
            :aria-label="`Tarif du travail ${rowData.type}`"
            base-option="Coût effectif"
            :base-value="null"
            :options="rowData.tarifs"
            :disabled="!hasEditPermission"
            @update:model-value="(tarifId) => updateTarif(rowData, tarifId)"
          />
        </template>
        <template #facturation="{ rowData }">
          <facturation-choix
            :facturation="rowData.facturation"
            :label="rowData.type"
            :disabled="!hasEditPermission"
            @change="(facturation) => updateFacturation(rowData, facturation)"
          />
        </template>
        <template #montant="{ rowData }">
          <facturation-montant
            :facturation="rowData.facturation"
            :montant="rowData.montant"
            :inconnu="rowData.inconnu"
          />
        </template>
      </base-table>
    </template>
  </base-card>
</template>
