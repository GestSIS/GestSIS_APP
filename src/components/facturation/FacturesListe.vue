<script setup>
import { computed } from "vue";
import permissions from "../../composables/permissions.js";
import { useDownload } from "../../composables/useDownload.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import FactureService from "../../services/facturation/FactureService.js";
import { factureStatut } from "../../tools/facturation.js";
import { formatDate } from "../../tools/formatters.js";

const { factures } = defineProps({
  factures: { type: Array, required: true },
  loading: { type: Boolean, default: false },
});

const emit = defineEmits(["selected"]);

const hasInterventionPermission = useHasPermission(permissions.INTERVENTION.LECTURE);

const computedData = computed(() =>
  factures.map((f) => ({
    ...f,
    objet: f.intervention.objet,
    interventionLabel: `${formatDate(f.intervention.date_debut)} - ${f.intervention.objet}`,
    rappel: f.dernierRappel ? `Rappel ${f.rappels.length}` : "",
  })),
);

// `formatter` : valeur de l'export CSV pour les colonnes avec un slot
const texte = (value) => value;
const fields = [
  { title: "N°", key: "numero" },
  { title: "Débiteur", key: "nomDebiteur" },
  { title: "Intervention", key: "objet", slot: "intervention", formatter: texte },
  {
    title: "Montant CHF",
    key: "montantDu",
    type: Number,
  },
  { title: "Émise le", key: "date_emission", type: Date },
  { title: "Échéance", key: "echeance", slot: "echeance", formatter: formatDate },
  { title: "Dernier rappel", key: "rappel", slot: "rappel", formatter: texte },
  {
    title: "Statut",
    key: "statut",
    slot: "statut",
    formatter: (statut) => factureStatut(statut).label,
  },
  { title: "Actions", slot: "actions", columnClass: "text-nowrap" },
];

const { download } = useDownload();
const downloadFacture = ({ id, numero }) =>
  download(
    () => FactureService.downloadFacture(id, `facture-${numero}.pdf`),
    "Erreur lors de la génération de la facture",
  );
</script>

<template>
  <base-card>
    <template #body-table>
      <base-table
        :data="computedData"
        :loading="loading"
        :fields="fields"
        show-count
        selectable
        @selected="(facture) => emit('selected', facture)"
        no-data="Aucune facture à afficher"
      >
        <template #intervention="{ rowData }">
          <router-link
            v-if="hasInterventionPermission"
            :to="{ name: 'intervention-details', params: { id: rowData.intervention_id } }"
            class="badge bg-primary text-decoration-none text-wrap text-start"
          >
            {{ rowData.interventionLabel }}
            <font-awesome-icon :icon="['fas', 'up-right-from-square']" class="ms-1" />
          </router-link>
          <template v-else>{{ rowData.interventionLabel }}</template>
        </template>
        <template #echeance="{ rowData }">
          {{ formatDate(rowData.echeance) }}
          <div v-if="rowData.joursRetard > 0" class="small text-danger">
            dépassée de {{ rowData.joursRetard }} j
          </div>
        </template>
        <template #rappel="{ rowData }">
          {{ rowData.rappel }}
          <div class="small text-body-secondary">{{ formatDate(rowData.dernierRappel?.date) }}</div>
        </template>
        <template #statut="{ rowData }">
          <status-badge :status="factureStatut(rowData.statut)" />
          <div v-if="rowData.date_paiement" class="small text-body-secondary">
            payée le {{ formatDate(rowData.date_paiement) }}
          </div>
        </template>
        <template #actions="{ rowData }">
          <router-link
            :to="{ name: 'facture', params: { id: rowData.id } }"
            aria-label="Ouvrir la facture"
            class="btn btn-outline-primary border-0"
          >
            <font-awesome-icon :icon="['far', 'eye']" />
          </router-link>
          <button
            type="button"
            aria-label="Imprimer la facture"
            class="btn btn-outline-primary border-0"
            @click="downloadFacture(rowData)"
          >
            <font-awesome-icon :icon="['far', 'file-pdf']" />
          </button>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
