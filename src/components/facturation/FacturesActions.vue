<script setup>
import { useDownload } from "../../composables/useDownload.js";
import FactureService from "../../services/facturation/FactureService.js";

const { facture } = defineProps({
  // Facture sélectionnée dans la liste, avec ses valeurs calculées (detailFacture)
  facture: { type: Object, default: null },
});

const { download } = useDownload();
const downloadFacture = () =>
  download(
    () => FactureService.downloadFacture(facture.id, `facture-${facture.numero}.pdf`),
    "Erreur lors de la génération de la facture",
  );
const downloadRappel = () =>
  download(
    () =>
      FactureService.downloadRappel(
        facture.id,
        facture.dernierRappel.id,
        `facture-${facture.numero}-rappel-${facture.rappels.length}.pdf`,
      ),
    "Erreur lors de la génération du rappel",
  );
</script>

<template>
  <base-card title="Actions" body-class="d-grid gap-1">
    <template #body>
      <router-link v-slot="{ navigate }" custom :to="`/factures/${facture?.id}`">
        <button
          type="button"
          :disabled="!facture"
          class="btn btn-outline-primary"
          @click="navigate"
        >
          Ouvrir
        </button>
      </router-link>
      <button
        type="button"
        :disabled="!facture"
        class="btn btn-outline-primary"
        @click="downloadFacture"
      >
        Imprimer la facture
      </button>
      <button
        type="button"
        :disabled="!facture?.dernierRappel"
        class="btn btn-outline-primary"
        @click="downloadRappel"
      >
        Imprimer le dernier rappel
      </button>
    </template>
  </base-card>
</template>
