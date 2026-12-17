<script setup>
import { computed } from "vue";
import { FACTURE_STATUT, detailFacture, factureStatut } from "../../tools/facturation.js";
import { formatDate, formatNumber } from "../../tools/formatters.js";

const { facture } = defineProps({
  facture: { type: Object, required: true },
});

const computedData = computed(() => {
  const { statut, rappels, montantDu, echeance, nomDebiteur } = detailFacture(facture);

  let infos = [
    { label: "Montant dû", value: `CHF ${formatNumber(montantDu)}` },
    {
      label: "Échéance",
      value: formatDate(echeance),
      detail: rappels.length > 0 ? `après ${rappels.length} rappel(s)` : "",
    },
  ];
  if (statut >= FACTURE_STATUT.PAYEE) {
    infos = [
      { label: "Montant payé", value: `CHF ${formatNumber(facture.montant_paiement)}` },
      { label: "Payée le", value: formatDate(facture.date_paiement) },
    ];
  } else if (statut === FACTURE_STATUT.ANNULEE) {
    infos = [
      { label: "Montant", value: `CHF ${formatNumber(facture.total)}` },
      { label: "Annulée le", value: formatDate(facture.date_annulation) },
    ];
  }

  return {
    status: factureStatut(statut),
    infos: [
      ...infos,
      { label: "Débiteur", value: nomDebiteur },
      { label: "Émise le", value: formatDate(facture.date_emission) },
    ],
  };
});
</script>

<template>
  <base-card>
    <template #title>
      Facture {{ facture.numero }}
      <status-badge :status="computedData.status" class="ms-2" />
    </template>
    <template #header>
      <router-link :to="{ name: 'facture', params: { id: facture.id } }" class="btn btn-primary">
        Voir la facture
      </router-link>
    </template>
    <template #body>
      <dl class="row mb-0">
        <div v-for="i in computedData.infos" :key="i.label" class="col-6 col-lg-3">
          <dt class="fw-normal text-body-secondary">{{ i.label }}</dt>
          <dd class="fs-5">
            {{ i.value }}
            <span v-if="i.detail" class="d-block small text-body-secondary">{{ i.detail }}</span>
          </dd>
        </div>
      </dl>
    </template>
  </base-card>
</template>
