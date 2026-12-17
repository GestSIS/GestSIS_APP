<script setup>
import { computed } from "vue";
import FactureProchainesEtapes from "./FactureProchainesEtapes.vue";
import permissions from "../../composables/permissions.js";
import { useDownload } from "../../composables/useDownload.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import FactureService from "../../services/facturation/FactureService.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useFactureStore } from "../../stores/facturation/Facture.js";
import { FACTURE_STATUT } from "../../tools/facturation.js";
import { formatDate, formatNumber, parseDate } from "../../tools/formatters.js";

const { facture } = defineProps({
  facture: { type: Object, required: true },
});

const factureStore = useFactureStore();
const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);
const hasComptabilitePermission = useHasPermission(permissions.COMPTABILITE.MODIFICATION);

const { ANNULEE, COMPTABILISEE, PAYEE, PAIEMENT_COMPTABILISE } = FACTURE_STATUT;

const detailRappel = ({ date, delai, frais }) => {
  const echeance = parseDate(date);
  echeance.setDate(echeance.getDate() + delai);
  const detailFrais = Number(frais) > 0 ? `, frais CHF ${formatNumber(frais)}` : "";
  return `Nouvelle échéance ${formatDate(echeance)}${detailFrais}`;
};

const { download } = useDownload();
const downloadFacture = () =>
  download(
    () => FactureService.downloadFacture(facture.id, `facture-${facture.numero}.pdf`),
    "Erreur lors de la génération de la facture",
  );
const downloadRappel = (rappelId, numero) =>
  download(
    () =>
      FactureService.downloadRappel(
        facture.id,
        rappelId,
        `facture-${facture.numero}-rappel-${numero}.pdf`,
      ),
    "Erreur lors de la génération du rappel",
  );

// Étapes de la facture. `undo` : retour en arrière, possible seulement depuis la dernière étape.
const computedData = computed(() => {
  const { id, statut, rappels, isOuverte } = facture;
  const canEdit = hasEditPermission.value;
  const canComptabiliser = hasComptabilitePermission.value;

  const etapes = [
    {
      titre: "Facture émise",
      icon: ["fas", "file-invoice-dollar"],
      badgeClass: "bg-info",
      date: facture.date_emission,
      detail: `Échéance ${formatDate(facture.date_echeance)}`,
      print: downloadFacture,
    },
  ];
  if (facture.date_comptabilisation) {
    etapes.push({
      titre: "Comptabilisée",
      icon: ["fas", "calculator"],
      badgeClass: "bg-primary",
      date: facture.date_comptabilisation,
      undo: canComptabiliser &&
        statut === COMPTABILISEE && {
          label: "Annuler la comptabilisation",
          question: "La facture revient au statut « Émise ».",
          action: () => factureStore.annulerComptabilisation(id),
        },
    });
  }
  rappels.forEach((rappel, index) =>
    etapes.push({
      titre: `Rappel ${index + 1}`,
      icon: ["fas", "bell"],
      badgeClass: "bg-warning",
      date: rappel.date,
      detail: detailRappel(rappel),
      print: () => downloadRappel(rappel.id, index + 1),
      undo: canEdit &&
        isOuverte &&
        index === rappels.length - 1 && {
          label: "Supprimer le rappel",
          question: "L'échéance et les frais de ce rappel ne s'appliquent plus.",
          action: () => factureStore.removeRappel(id, rappel.id),
        },
    }),
  );
  if (facture.date_paiement) {
    etapes.push({
      titre: "Paiement reçu",
      icon: ["fas", "check"],
      badgeClass: "bg-success",
      date: facture.date_paiement,
      detail: [`CHF ${formatNumber(facture.montant_paiement)}`, facture.reference_paiement]
        .filter(Boolean)
        .join(", "),
      undo: canEdit &&
        statut === PAYEE && {
          label: "Annuler le paiement",
          question: "La date, le montant et la référence du paiement sont effacés.",
          action: () => factureStore.annulerPaiement(id),
        },
    });
  }
  if (facture.date_comptabilisation_paiement) {
    etapes.push({
      titre: "Paiement comptabilisé",
      icon: ["fas", "calculator"],
      badgeClass: "bg-success",
      date: facture.date_comptabilisation_paiement,
      undo: canComptabiliser &&
        statut === PAIEMENT_COMPTABILISE && {
          label: "Annuler la comptabilisation du paiement",
          question: "La facture revient au statut « Payée ».",
          action: () => factureStore.annulerComptabilisationPaiement(id),
        },
    });
  }
  if (statut === ANNULEE) {
    etapes.push({
      titre: "Facture annulée",
      icon: ["fas", "ban"],
      badgeClass: "bg-danger",
      date: facture.date_annulation,
      detail: "Plus rien n'est dû, le numéro reste attribué.",
      undo: canEdit && {
        label: "Rétablir la facture",
        question: "Le montant de la facture est de nouveau dû.",
        action: () => factureStore.retablir(id),
      },
    });
  }

  return { etapes };
});

const { confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const undo = async ({ label, question, action }) => {
  if (await confirm(`${label} ?`, question, { confirmer: label, annuler: "Fermer" })) {
    await submit(action);
  }
};
</script>

<template>
  <base-card title="Suivi">
    <template #body>
      <base-timeline>
        <base-timeline-item
          v-for="e in computedData.etapes"
          :key="e.titre"
          :title="e.titre"
          :date="formatDate(e.date)"
          :icon="e.icon"
          :badge-class="e.badgeClass"
        >
          <p v-if="e.detail" class="mb-0">{{ e.detail }}</p>
          <div v-if="e.print || e.undo" class="d-flex flex-wrap gap-2 mt-2">
            <button
              v-if="e.print"
              type="button"
              class="btn btn-sm btn-outline-primary"
              @click="e.print"
            >
              <font-awesome-icon :icon="['far', 'file-pdf']" class="me-1" />
              Imprimer
            </button>
            <button
              v-if="e.undo"
              type="button"
              class="btn btn-sm btn-outline-danger"
              :disabled="isSubmitting"
              @click="undo(e.undo)"
            >
              {{ e.undo.label }}
            </button>
          </div>
        </base-timeline-item>
        <facture-prochaines-etapes :facture="facture" />
      </base-timeline>
    </template>
  </base-card>
</template>
