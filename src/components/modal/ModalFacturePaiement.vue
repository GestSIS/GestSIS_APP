<script setup>
import { reactive } from "vue";
import { useSubmit } from "../../composables/useSubmit.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useFactureStore } from "../../stores/facturation/Facture.js";
import { formatNumber } from "../../tools/formatters.js";
import { toLocalIsoDate } from "../../tools/index.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const factureStore = useFactureStore();
const form = reactive({
  date_paiement: toLocalIsoDate(),
  montant_paiement: data.facture.montantDu.toFixed(2),
  reference_paiement: "",
});

const { closeModal } = useModalStore();
const { errors, isSubmitting, submit } = useSubmit();
const save = async () => {
  const { ok } = await submit(() => factureStore.payer(data.facture.id, form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">Enregistrer le paiement</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <p>
        Montant dû : CHF {{ formatNumber(data.facture.montantDu) }}
        <template v-if="data.facture.frais > 0">
          (dont {{ formatNumber(data.facture.frais) }} de frais de rappel)
        </template>
      </p>
      <div class="row g-3">
        <base-input
          v-model="form.date_paiement"
          label="Date du paiement"
          type="date"
          required
          :error="errors['date_paiement']"
          class="col-md-6"
        />
        <base-input
          v-model="form.montant_paiement"
          label="Montant reçu"
          type="number"
          min="0.01"
          max="999999.99"
          step="0.01"
          required
          :error="errors['montant_paiement']"
          class="col-md-6"
        >
          <template #append-text>CHF</template>
        </base-input>
        <base-input
          v-model="form.reference_paiement"
          label="Référence"
          placeholder="Extrait de compte, référence du virement…"
          maxlength="255"
          :error="errors['reference_paiement']"
          class="col-12"
        />
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">Enregistrer</button>
    </div>
  </form>
</template>
