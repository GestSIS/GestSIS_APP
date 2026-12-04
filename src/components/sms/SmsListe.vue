<script setup>
import { computed } from "vue";
import { formatDateTime } from "../../tools/formatters.js";
import { useSmsStore } from "../../stores/sms/Sms.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import permissions from "../../composables/permissions.js";

const { sms, loading, showExercice } = defineProps({
  sms: {
    type: Array,
    default: () => [],
  },
  loading: {
    type: Boolean,
    default: false,
  },
  showExercice: {
    type: Boolean,
    default: false,
  },
});

const destinataireLabel = (numero) =>
  numero.sapeur ? `${numero.sapeur.nom} ${numero.sapeur.prenom}` : numero.numero;

const smsStore = useSmsStore();
const { confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const hasSmsEnvoiePermission = useHasPermission(permissions.SMS.ENVOIE);

// date_envoie est l'heure de Zurich telle que saisie, malgré le « Z » ajouté par l'API
const canCancel = (sms) =>
  new Date(sms.date_envoie.slice(0, 19)) > new Date() &&
  sms.sms_numeros.some((n) => n.transaction_reference && !n.date_annulation);

const cancel = async (sms) => {
  if (
    await confirm(
      "Voulez-vous annuler ce SMS planifié ?",
      "Il ne sera envoyé à aucun destinataire.",
    )
  ) {
    await submit(
      () => smsStore.cancelSms(sms.id),
      "Erreur lors de l'annulation du SMS",
      "SMS annulé.",
    );
  }
};

// Destinataire annulé : badge jaune barré, avec la date d'annulation en infobulle
const numeroClass = (numero, color) =>
  numero.date_annulation
    ? "bg-warning text-dark text-decoration-line-through"
    : `${color} text-decoration-none`;
const numeroTooltip = (numero, label) =>
  numero.date_annulation ? `${label} - annulé le ${formatDateTime(numero.date_annulation)}` : label;

const fields = computed(() => [
  {
    title: "Programmé le",
    key: "date_envoie",
    titleClass: "align-middle",
    type: "datetime",
  },
  {
    title: "Envoyé le",
    key: "date_programme",
    titleClass: "align-middle",
    type: "datetime",
  },
  ...(showExercice
    ? [
        {
          title: "Exercice",
          key: "exerciceLabel",
          slot: "exercice",
          titleClass: "align-middle",
        },
      ]
    : []),
  {
    title: "Message",
    key: "message",
    type: "multiline",
  },
  {
    title: "Numéros",
    key: "sms_numeros",
    slot: "numeros",
  },
  ...(hasSmsEnvoiePermission.value
    ? [
        {
          title: "Actions",
          slot: "actions",
          titleClass: "align-middle text-center",
          columnClass: "align-middle text-center",
        },
      ]
    : []),
]);
</script>

<template>
  <base-table
    :loading="loading"
    :selectable="true"
    :fields="fields"
    no-data="Aucun sms"
    :data="sms"
  >
    <template #exercice="{ rowData }">
      <router-link
        v-if="rowData.exercice_id"
        class="badge bg-primary text-decoration-none"
        :to="{ name: 'exercice-details', params: { id: rowData.exercice_id } }"
      >
        <font-awesome-icon :icon="['fas', 'calendar-alt']" class="me-1" />
        {{ new Date(rowData.exercice.date).toLocaleDateString("fr-CH") }}
        {{ rowData.exercice.categorie?.designation ?? "" }}
        <br />
        {{ rowData.exercice.designation }}
      </router-link>
    </template>
    <template #numeros="{ rowData }">
      <template v-for="n in rowData.sms_numeros" :key="n.id">
        <router-link
          v-if="n.sapeur"
          class="badge me-1"
          :class="numeroClass(n, 'bg-primary')"
          v-tooltip.bottom="numeroTooltip(n, n.numero)"
          :to="{ name: 'sapeur-details', params: { id: n.sapeur_id } }"
        >
          <font-awesome-icon :icon="['fas', 'user']" class="me-1" />{{ destinataireLabel(n) }}
        </router-link>
        <span
          v-else
          class="badge me-1"
          :class="numeroClass(n, 'bg-secondary')"
          v-tooltip.bottom="n.date_annulation ? numeroTooltip(n, 'SMS') : null"
        >
          {{ n.numero }}
        </span>
      </template>
    </template>
    <template #actions="{ rowData }">
      <button
        v-if="canCancel(rowData)"
        title="Annuler le SMS planifié"
        class="btn btn-outline-danger border-0"
        :disabled="isSubmitting"
        @click="cancel(rowData)"
      >
        <font-awesome-icon :icon="['fas', 'ban']" />
      </button>
    </template>
  </base-table>
</template>
