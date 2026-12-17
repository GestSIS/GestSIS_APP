<script setup>
import { computed, reactive } from "vue";
import { useRouter } from "vue-router";
import { useSubmit } from "../../composables/useSubmit.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useInterventionFacturationStore } from "../../stores/facturation/InterventionFacturation.js";
import { formatDate, formatNumber, parseDate } from "../../tools/formatters.js";
import { toLocalIsoDate } from "../../tools/index.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const facturationStore = useInterventionFacturationStore();

const form = reactive({ date_emission: toLocalIsoDate() });

const computedData = computed(() => {
  const echeance = parseDate(form.date_emission);
  echeance?.setDate(echeance.getDate() + data.delai);
  return { echeance: formatDate(echeance) };
});

const router = useRouter();
const { closeModal } = useModalStore();
const { errors, isSubmitting, submit } = useSubmit();
const save = async () => {
  const { ok, data: facture } = await submit(
    () => facturationStore.emettre(form.date_emission),
    "Erreur lors de l'émission de la facture",
  );
  if (ok) {
    closeModal();
    router.push({ name: "facture", params: { id: facture.id } });
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">Émettre la facture</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <p>
        La facture reçoit son numéro et son contenu est figé. L'intervention n'est plus modifiable.
      </p>
      <base-input
        v-model="form.date_emission"
        label="Date de la facture"
        type="date"
        required
        :error="errors['date_emission']"
        class="mb-3"
      />
      <dl class="row mb-0">
        <dt class="col-4 fw-normal">Montant</dt>
        <dd class="col-8">CHF {{ formatNumber(data.total) }}</dd>
        <dt class="col-4 fw-normal">Échéance</dt>
        <dd class="col-8 mb-0">{{ computedData.echeance }} ({{ data.delai }} jours)</dd>
      </dl>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">Émettre</button>
    </div>
  </form>
</template>
