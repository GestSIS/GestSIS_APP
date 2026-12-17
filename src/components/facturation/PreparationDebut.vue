<script setup>
import { computed, ref, watch } from "vue";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useInterventionFacturationStore } from "../../stores/facturation/InterventionFacturation.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import {
  INTERVENTION_FACTURATION_STATUT,
  interventionFacturationChoix,
} from "../../tools/intervention.js";

// Tant que la préparation n'est pas commencée : décision de facturer, puis début de la préparation
const { intervention } = defineProps({
  intervention: { type: Object, required: true },
});

const facturationStore = useInterventionFacturationStore();
const interventionStore = useInterventionStore();
const hasDecisionPermission = useHasPermission([
  permissions.INTERVENTION.VALIDATION,
  permissions.FACTURE.MODIFICATION,
]);
const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);

const { A_CHOISIR, A_FACTURER, NON_FACTURE } = INTERVENTION_FACTURATION_STATUT;

// Le statut se change aussi en haut à droite de la page
const statut = ref(intervention.statut_facturation);
watch(
  () => intervention.statut_facturation,
  (value) => (statut.value = value),
);

const computedData = computed(() => ({
  canPreparer: hasEditPermission.value && intervention.statut_facturation !== NON_FACTURE,
  aide:
    intervention.statut_facturation === A_CHOISIR
      ? "L'intervention passera au statut « A facturer »."
      : "Le débiteur et les réglages par défaut seront repris de l'intervention et de la configuration.",
}));

const { isSubmitting, submit } = useSubmit();
const updateStatut = async () => {
  await submit(
    () => interventionStore.updateStatutFacturation(intervention.id, statut.value),
    "Erreur lors de l'enregistrement de la décision de facturer",
    "Décision enregistrée",
  );
  // Après une erreur, la liste revient au statut enregistré
  statut.value = intervention.statut_facturation;
};
// Préparer la facture vaut décision de facturer
const preparer = () =>
  submit(async () => {
    if (intervention.statut_facturation === A_CHOISIR) {
      await interventionStore.updateStatutFacturation(intervention.id, A_FACTURER);
    }
    // Une préparation déjà commencée est conservée quand la décision change
    if (facturationStore.preparation === null) {
      await facturationStore.addPreparation();
    }
  }, "Erreur lors de la préparation de la facture");
</script>

<template>
  <div class="row">
    <div class="col-lg-8 col-xl-6">
      <base-card title="Facturation">
        <template #body>
          <base-select
            v-model="statut"
            label="Statut"
            :options="interventionFacturationChoix"
            :disabled="!hasDecisionPermission"
            @change="updateStatut"
          />
          <div v-if="computedData.canPreparer" class="mt-3">
            <button
              type="button"
              class="btn btn-primary"
              :disabled="isSubmitting"
              @click="preparer"
            >
              Préparer la facture
            </button>
            <p class="small text-body-secondary mt-2 mb-0">{{ computedData.aide }}</p>
          </div>
        </template>
      </base-card>
    </div>
  </div>
</template>
