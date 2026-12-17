<script setup>
import { computed } from "vue";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { FACTURE_STATUT } from "../../tools/facturation.js";
import { formatDate } from "../../tools/formatters.js";

const { facture } = defineProps({
  // Facture avec ses valeurs calculées (detailFacture)
  facture: { type: Object, required: true },
});

const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);
const hasComptabilitePermission = useHasPermission(permissions.COMPTABILITE.MODIFICATION);

const { EMISE, COMPTABILISEE, PAYEE } = FACTURE_STATUT;
const computedData = computed(() => ({
  isAComptabiliser: facture.statut === EMISE,
  isPaiementAComptabiliser: facture.statut === PAYEE,
  paiement:
    facture.joursRetard > 0
      ? {
          title: "Paiement en retard",
          icon: ["fas", "triangle-exclamation"],
          badgeClass: "bg-danger",
        }
      : { title: "Paiement attendu", icon: ["far", "clock"] },
  canPayer: hasEditPermission.value && facture.statut === COMPTABILISEE,
}));

const { showModal } = useModalStore();
const changerStatut = (action) =>
  showModal({ component: "ModalFactureStatut", data: { factureId: facture.id, action } });
const payer = () => showModal({ component: "ModalFacturePaiement", data: { facture } });
const rappeler = () => showModal({ component: "ModalFactureRappel", data: { facture } });
</script>

<template>
  <base-timeline-item
    v-if="computedData.isAComptabiliser"
    title="À comptabiliser"
    :icon="['far', 'clock']"
  >
    <p class="mb-0">Nécessaire avant d'enregistrer le paiement</p>
    <button
      v-if="hasComptabilitePermission"
      type="button"
      class="btn btn-sm btn-primary mt-2"
      @click="changerStatut('comptabiliser')"
    >
      Comptabiliser…
    </button>
  </base-timeline-item>
  <base-timeline-item v-if="facture.isOuverte" v-bind="computedData.paiement">
    <p class="mb-0">Échéance {{ formatDate(facture.echeance) }}</p>
    <div v-if="hasEditPermission" class="d-flex flex-wrap gap-2 mt-2">
      <button
        v-if="computedData.canPayer"
        type="button"
        class="btn btn-sm btn-primary"
        @click="payer"
      >
        Enregistrer le paiement…
      </button>
      <button type="button" class="btn btn-sm btn-outline-primary" @click="rappeler">
        Nouveau rappel…
      </button>
    </div>
  </base-timeline-item>
  <base-timeline-item
    v-if="computedData.isPaiementAComptabiliser"
    title="Paiement à comptabiliser"
    :icon="['far', 'clock']"
  >
    <button
      v-if="hasComptabilitePermission"
      type="button"
      class="btn btn-sm btn-primary mt-2"
      @click="changerStatut('comptabiliserPaiement')"
    >
      Comptabiliser le paiement…
    </button>
  </base-timeline-item>
</template>
