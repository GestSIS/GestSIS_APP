<script setup>
import { computed, reactive } from "vue";
import { useSubmit } from "../../composables/useSubmit.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useFactureStore } from "../../stores/facturation/Facture.js";
import { formatDate, formatNumber, parseDate } from "../../tools/formatters.js";
import { toLocalIsoDate } from "../../tools/index.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const factureStore = useFactureStore();
const form = reactive({ date: toLocalIsoDate(), delai: 10, frais: 0 });

const computedData = computed(() => {
  const echeance = parseDate(form.date);
  echeance?.setDate(echeance.getDate() + Number(form.delai));
  return {
    echeance: formatDate(echeance),
    montantDu: formatNumber(data.facture.montantDu + Number(form.frais)),
  };
});

const { closeModal } = useModalStore();
const { errors, isSubmitting, submit } = useSubmit();
const save = async () => {
  const { ok } = await submit(() => factureStore.addRappel(data.facture.id, form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">Rappel {{ data.facture.rappels.length + 1 }}</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <div class="row g-3 mb-3">
        <base-input
          v-model="form.date"
          label="Date du rappel"
          type="date"
          required
          :error="errors['date']"
          class="col-12"
        />
        <base-input
          v-model="form.delai"
          label="Nouveau délai"
          type="number"
          min="1"
          max="365"
          required
          :error="errors['delai']"
          class="col-md-6"
        >
          <template #append-text>jours</template>
        </base-input>
        <base-input
          v-model="form.frais"
          label="Frais de rappel"
          type="number"
          min="0"
          max="999999.99"
          step="0.01"
          required
          :error="errors['frais']"
          class="col-md-6"
        >
          <template #append-text>CHF</template>
        </base-input>
      </div>
      <dl class="row mb-0">
        <dt class="col-5 fw-normal">Nouvelle échéance</dt>
        <dd class="col-7">{{ computedData.echeance }}</dd>
        <dt class="col-5 fw-normal">Montant dû</dt>
        <dd class="col-7 mb-0">CHF {{ computedData.montantDu }}</dd>
      </dl>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        Enregistrer le rappel
      </button>
    </div>
  </form>
</template>
