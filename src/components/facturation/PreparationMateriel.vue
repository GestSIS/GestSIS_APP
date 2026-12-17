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
import { useVehiculeStore } from "../../stores/intervention/Vehicule.js";
import {
  FACTURATION,
  TARIF_SECTION,
  colonnesMateriel,
  colonnesVehicule,
  prixParUnite,
  sommeFacturee,
  tarifLabel,
  tarifsProposes,
} from "../../tools/facturation.js";
import { formatNumber } from "../../tools/formatters.js";
import { indexedData } from "../../tools/index.js";

const { preparation } = defineProps({
  preparation: { type: Object, required: true },
});

const facturationStore = useInterventionFacturationStore();
const tarifGrilleStore = useTarifGrilleStore();
const uniteStore = useUniteStore();
const vehiculeStore = useVehiculeStore();
const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);

// Au moins un prix du tarif a sa quantité saisie ; un forfait n'en a pas besoin
const isApplicable = (tarif, { colonnes, data }) =>
  tarif.composantes.some((c) => {
    const { quantite } = colonnes[c.type_unite_id];
    return quantite === undefined || Number(data[quantite]) > 0;
  });

// `materiels` réunit les véhicules et le matériel engagés. Chacun donne une ligne avec son tarif,
// puis une ligne par prix de ce tarif.
const computedData = computed(() => {
  const unites = indexedData(uniteStore.liste);
  const vehicules = indexedData(vehiculeStore.liste);
  const grille = tarifGrilleStore.liste.find((g) => g.id === preparation.tarif_grille_id);

  const materiels = [
    ...facturationStore.vehicules.map((v) => ({
      id: `vehicule-${v.id}`,
      data: v,
      designation: vehicules[v.vehicule_id]?.designation,
      section: TARIF_SECTION.VEHICULE,
      colonnes: colonnesVehicule,
      action: "updateVehicule",
      facturable: true,
      lignes: facturationStore.lignes.filter((l) => l.intervention_vehicule_id === v.id),
    })),
    ...facturationStore.materiels.map((m) => ({
      id: `materiel-${m.id}`,
      data: m,
      designation: m.designation,
      section: TARIF_SECTION.MATERIEL,
      colonnes: colonnesMateriel,
      action: "updateMateriel",
      // Les lignes de l'ancienne liste de matériel n'ont pas de type
      facturable: m.materiel_type_id !== null,
      lignes: facturationStore.lignes.filter((l) => l.intervention_materiel_id === m.id),
    })),
  ];

  return materiels.flatMap((materiel) => {
    // Le tarif déjà choisi reste proposé, même si la quantité a été retirée depuis
    const tarifs = tarifsProposes(grille, materiel.section, materiel.data.tarif_id).filter(
      (t) => t.id === materiel.data.tarif_id || isApplicable(t, materiel),
    );
    const tarif = tarifs.find((t) => t.id === materiel.data.tarif_id);

    return [
      {
        ...materiel,
        isPrix: false,
        tarifs: tarifs.map((t) => ({ id: t.id, designation: tarifLabel(t, unites) })),
        montant: tarif ? formatNumber(sommeFacturee(materiel.lignes)) : "—",
      },
      ...(tarif?.composantes ?? []).map((c) => {
        const { facturation, quantite } = materiel.colonnes[c.type_unite_id];
        const valeur = quantite ? materiel.data[quantite] : 1;
        return {
          ...materiel,
          id: `${materiel.id}-${c.id}`,
          isPrix: true,
          designation: c.designation,
          colonne: facturation,
          facturation: materiel.data[facturation],
          // Des heures ou des km non saisis ne donnent rien sur la facture
          renseigne: valeur !== null,
          quantite:
            valeur === null
              ? "non renseigné"
              : quantite
                ? `${Number(valeur)} ${unites[c.type_unite_id]?.abreviation}`
                : "",
          prix: prixParUnite(c.prix, unites[c.type_unite_id]),
          montant: materiel.lignes.find((l) => l.type_unite_id === c.type_unite_id)?.total ?? null,
        };
      }),
    ];
  });
});

const fields = [
  { title: "Désignation", slot: "designation" },
  { title: "Tarif", slot: "tarif" },
  {
    title: "Quantité",
    key: "quantite",
    titleClass: "text-end",
    columnClass: "text-end text-nowrap",
  },
  { title: "Prix", key: "prix", titleClass: "text-end", columnClass: "text-end text-nowrap" },
  { title: "Facturation", slot: "facturation" },
  { title: "Montant", slot: "montant", titleClass: "text-end", columnClass: "text-end" },
];

const { submit } = useSubmit();
// Avec un nouveau tarif, tout est facturé. L'API ignore les statuts dont le tarif n'a pas l'unité.
const updateTarif = ({ data, colonnes, action }, tarifId) => {
  const statuts = Object.values(colonnes).map(({ facturation }) => [
    facturation,
    tarifId === null ? null : FACTURATION.FACTURE,
  ]);
  return submit(() =>
    facturationStore[action](data.id, { ...Object.fromEntries(statuts), tarif_id: tarifId }),
  );
};
const updateFacturation = ({ data, action, colonne }, facturation) =>
  submit(() => facturationStore[action](data.id, { [colonne]: facturation }));
</script>

<template>
  <base-card title="Véhicules et matériel">
    <template #header>
      <router-link :to="{ name: 'intervention-materiel-vehicule' }">
        Voir les quantités
      </router-link>
    </template>
    <template #body-table>
      <base-table
        :data="computedData"
        :fields="fields"
        :sortable="false"
        :row-class="(row) => (row.isPrix ? '' : 'table-light')"
        hide-download
        no-data="Aucun véhicule ni matériel engagé"
      >
        <template #designation="{ rowData }">
          <strong v-if="!rowData.isPrix">{{ rowData.designation }}</strong>
          <span v-else class="ps-3">{{ rowData.designation }}</span>
        </template>
        <template #tarif="{ rowData }">
          <template v-if="!rowData.isPrix">
            <base-select
              v-if="rowData.facturable"
              :model-value="rowData.data.tarif_id"
              :aria-label="`Tarif de ${rowData.designation}`"
              base-option="Non facturé"
              :base-value="null"
              :options="rowData.tarifs"
              :disabled="!hasEditPermission"
              @update:model-value="(tarifId) => updateTarif(rowData, tarifId)"
            />
            <span v-else class="small text-body-secondary">
              Ancienne liste de matériel, non facturable
            </span>
          </template>
        </template>
        <template #facturation="{ rowData }">
          <facturation-choix
            v-if="rowData.isPrix && rowData.renseigne"
            :facturation="rowData.facturation"
            :label="rowData.designation"
            :disabled="!hasEditPermission"
            @change="(facturation) => updateFacturation(rowData, facturation)"
          />
        </template>
        <template #montant="{ rowData }">
          <strong v-if="!rowData.isPrix">{{ rowData.montant }}</strong>
          <facturation-montant
            v-else
            :facturation="rowData.facturation"
            :montant="rowData.montant"
          />
        </template>
      </base-table>
    </template>
  </base-card>
</template>
