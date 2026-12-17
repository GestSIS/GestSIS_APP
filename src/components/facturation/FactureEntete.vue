<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";
import permissions from "../../composables/permissions.js";
import { useDownload } from "../../composables/useDownload.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import FactureService from "../../services/facturation/FactureService.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useFactureStore } from "../../stores/facturation/Facture.js";
import { FACTURE_STATUT } from "../../tools/facturation.js";
import { formatDate, formatNumber } from "../../tools/formatters.js";

const { facture } = defineProps({
  // Facture avec ses valeurs calculées (detailFacture)
  facture: { type: Object, required: true },
});

const compteStore = useCompteStore();
const factureStore = useFactureStore();
const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);
const hasInterventionPermission = useHasPermission(permissions.INTERVENTION.LECTURE);

const { ANNULEE, EMISE, PAYEE } = FACTURE_STATUT;
const computedData = computed(() => {
  const { statut, joursRetard, frais } = facture;

  let montant = {
    label: "Montant dû",
    value: facture.montantDu,
    detail: frais > 0 ? `dont ${formatNumber(frais)} de frais de rappel` : "",
  };
  if (statut >= PAYEE) {
    montant = {
      label: "Montant payé",
      value: facture.montant_paiement,
      detail: `le ${formatDate(facture.date_paiement)}`,
    };
  } else if (statut === ANNULEE) {
    montant = { label: "Montant annulé", value: facture.total, detail: "" };
  }

  return {
    montant,
    retard: joursRetard > 0 ? `dépassée de ${joursRetard} j` : "",
    compte: compteStore.liste.find((c) => c.id === facture.compte_id)?.label,
    canAnnuler: hasEditPermission.value && facture.isOuverte,
    // Une facture comptabilisée ne se supprime pas, même annulée ensuite
    canSupprimer:
      hasEditPermission.value &&
      [ANNULEE, EMISE].includes(statut) &&
      !facture.date_comptabilisation,
  };
});

const { showModal, confirm } = useModalStore();
const annuler = () =>
  showModal({
    component: "ModalFactureStatut",
    data: { factureId: facture.id, action: "annuler" },
  });

const { download } = useDownload();
const downloadFacture = () =>
  download(
    () => FactureService.downloadFacture(facture.id, `facture-${facture.numero}.pdf`),
    "Erreur lors de la génération de la facture",
  );

const router = useRouter();
const { isSubmitting, submit } = useSubmit();
const supprimer = async () => {
  const confirmed = await confirm(
    `Supprimer la facture ${facture.numero} ?`,
    "La facture et ses rappels sont supprimés définitivement. La préparation est conservée : elle peut être corrigée, puis émise de nouveau.",
  );
  if (!confirmed) {
    return;
  }
  const { ok } = await submit(
    () => factureStore.removeFacture(facture.id),
    "Erreur lors de la suppression de la facture",
    "Facture supprimée.",
  );
  if (ok) {
    router.push(
      hasInterventionPermission.value
        ? { name: "intervention-facturation", params: { id: facture.intervention_id } }
        : { name: "factures" },
    );
  }
};
</script>

<template>
  <base-card
    :title="`Facture ${facture.numero}`"
    header-class="d-flex flex-wrap justify-content-between align-items-center gap-2"
  >
    <template #header>
      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-sm btn-outline-primary" @click="downloadFacture">
          <font-awesome-icon :icon="['far', 'file-pdf']" class="me-1" />
          Imprimer
        </button>
        <base-dropdown
          v-if="computedData.canAnnuler || computedData.canSupprimer"
          title="Autres actions"
          button-class="btn btn-sm btn-outline-secondary"
          menu-class="dropdown-menu-end"
        >
          <button
            v-if="computedData.canAnnuler"
            type="button"
            class="dropdown-item text-danger"
            @click="annuler"
          >
            Annuler la facture…
          </button>
          <button
            v-if="computedData.canSupprimer"
            type="button"
            class="dropdown-item text-danger"
            :disabled="isSubmitting"
            @click="supprimer"
          >
            Supprimer pour refaire…
          </button>
        </base-dropdown>
      </div>
    </template>
    <template #body>
      <dl class="row row-cols-2 row-cols-lg-5 g-3 mb-0">
        <div>
          <dt class="fw-normal text-body-secondary">{{ computedData.montant.label }}</dt>
          <dd class="mb-0">
            <span class="fs-5 fw-bold">CHF {{ formatNumber(computedData.montant.value) }}</span>
            <div class="small text-body-secondary">{{ computedData.montant.detail }}</div>
          </dd>
        </div>
        <div>
          <dt class="fw-normal text-body-secondary">Échéance</dt>
          <dd class="mb-0">
            <span class="fs-5 fw-bold">{{ formatDate(facture.echeance) }}</span>
            <div class="small text-danger">{{ computedData.retard }}</div>
          </dd>
        </div>
        <div>
          <dt class="fw-normal text-body-secondary">Débiteur</dt>
          <dd class="mb-0">
            {{ facture.nomDebiteur }}
            <div class="small text-body-secondary">{{ facture.reference_debiteur }}</div>
          </dd>
        </div>
        <div>
          <dt class="fw-normal text-body-secondary">Intervention</dt>
          <dd class="mb-0">
            <router-link
              v-if="hasInterventionPermission"
              :to="{ name: 'intervention-details', params: { id: facture.intervention_id } }"
              class="badge bg-primary text-decoration-none text-wrap text-start"
            >
              {{ facture.intervention.objet }}
              <font-awesome-icon :icon="['fas', 'up-right-from-square']" class="ms-1" />
            </router-link>
            <template v-else>{{ facture.intervention.objet }}</template>
            <div class="small text-body-secondary">
              {{ formatDate(facture.intervention.date_debut) }}
            </div>
          </dd>
        </div>
        <div>
          <dt class="fw-normal text-body-secondary">Compte</dt>
          <dd class="mb-0">{{ computedData.compte }}</dd>
        </div>
      </dl>
    </template>
  </base-card>
</template>
