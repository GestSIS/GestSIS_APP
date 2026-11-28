<script setup>
import { computed } from "vue";
import { formatPhoneNumber } from "../../tools/formatters";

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
        class="chip theme-primary"
        :to="{ name: 'exercice-details', params: { id: rowData.exercice_id } }"
      >
        <font-awesome-icon :icon="['fas', 'calendar-alt']" class="me-1" />
        {{ new Date(rowData.exercice.date).toLocaleDateString("fr-CH") }}
        {{ rowData.exercice.designation }}
      </router-link>
    </template>
    <template #numeros="{ rowData }">
      <div class="d-flex flex-wrap gap-2">
        <template v-for="n in rowData.sms_numeros" :key="n.id">
          <router-link
            v-if="n.sapeur"
            class="chip theme-primary"
            v-tooltip.bottom="formatPhoneNumber(n.numero)"
            :to="{ name: 'sapeur-details', params: { id: n.sapeur_id } }"
          >
            <font-awesome-icon :icon="['fas', 'user']" />{{ destinataireLabel(n) }}
          </router-link>
          <span v-else class="chip theme-secondary">{{ formatPhoneNumber(n.numero) }}</span>
        </template>
      </div>
    </template>
  </base-table>
</template>
