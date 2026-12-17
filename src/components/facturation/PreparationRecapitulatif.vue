<script setup>
import { computed } from "vue";
import permissions from "../../composables/permissions.js";
import { useDownload } from "../../composables/useDownload.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useNotification } from "../../composables/useNotification.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useInterventionFacturationStore } from "../../stores/facturation/InterventionFacturation.js";
import {
  TARIF_SECTION,
  raisonEmissionBloquee,
  sommeFacturee,
  sommeOfferte,
} from "../../tools/facturation.js";
import { formatNumber } from "../../tools/formatters.js";
import { exportFileName } from "../../tools/index.js";

const { intervention, preparation } = defineProps({
  intervention: { type: Object, required: true },
  preparation: { type: Object, required: true },
});

const facturationStore = useInterventionFacturationStore();
const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);

const groupes = [
  { label: "Personnel", sections: [TARIF_SECTION.PERSONNEL] },
  { label: "Véhicules et matériel", sections: [TARIF_SECTION.VEHICULE, TARIF_SECTION.MATERIEL] },
  { label: "Travaux internes", sections: [TARIF_SECTION.TRAVAIL] },
  { label: "Autres positions", sections: [TARIF_SECTION.DIVERS] },
];

const computedData = computed(() => {
  const { lignes, travaux } = facturationStore;
  return {
    sousTotaux: preparation.forfait
      ? []
      : groupes.map(({ label, sections }) => ({
          label,
          total: sommeFacturee(lignes.filter((l) => sections.includes(l.section))),
        })),
    total: sommeFacturee(lignes),
    offert: sommeOfferte(lignes),
    raison: raisonEmissionBloquee({ intervention, preparation, travaux, lignes }),
  };
});

const { showModal } = useModalStore();
const { warning } = useNotification();
const emettre = () => {
  const { raison, total } = computedData.value;
  if (raison) {
    warning(raison);
    return;
  }
  showModal({
    component: "ModalEmettreFacture",
    data: { total, delai: preparation.delai_paiement },
  });
};

const { download } = useDownload();
const downloadApercu = () =>
  download(
    () =>
      facturationStore.downloadApercu(
        exportFileName(["apercu-facture", intervention.date_debut?.slice(0, 10)], "pdf"),
      ),
    "Erreur lors de la génération de l'aperçu",
  );
</script>

<template>
  <base-card title="Récapitulatif">
    <template #body>
      <dl v-if="computedData.sousTotaux.length" class="mb-0">
        <div
          v-for="s in computedData.sousTotaux"
          :key="s.label"
          class="d-flex justify-content-between gap-2"
        >
          <dt class="fw-normal">{{ s.label }}</dt>
          <dd class="mb-1">{{ formatNumber(s.total) }}</dd>
        </div>
      </dl>
      <div class="d-flex justify-content-between align-items-baseline fw-bold">
        <span>Total CHF</span>
        <span class="fs-4">{{ formatNumber(computedData.total) }}</span>
      </div>
      <p v-if="computedData.offert > 0" class="small text-body-secondary mb-0">
        Valeur offerte : {{ formatNumber(computedData.offert) }}
      </p>
      <div class="d-grid gap-2 mt-3">
        <button v-if="hasEditPermission" type="button" class="btn btn-primary" @click="emettre">
          Émettre la facture…
        </button>
        <button type="button" class="btn btn-outline-primary" @click="downloadApercu">
          Aperçu de la facture
        </button>
      </div>
    </template>
  </base-card>
</template>
