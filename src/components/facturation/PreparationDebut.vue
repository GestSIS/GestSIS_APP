<script setup>
import { computed } from "vue";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useInterventionFacturationStore } from "../../stores/facturation/InterventionFacturation.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { INTERVENTION_FACTURATION_STATUT } from "../../tools/intervention.js";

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
const textes = {
  [A_CHOISIR]: {
    titre: "Facturer cette intervention ?",
    texte: "Personne n'a encore décidé si cette intervention est facturée.",
  },
  [A_FACTURER]: {
    titre: "Intervention à facturer",
    texte:
      "La facture n'est pas encore préparée. Le débiteur et les réglages par défaut seront repris de l'intervention et de la configuration.",
  },
  [NON_FACTURE]: {
    titre: "Intervention non facturée",
    texte: "Aucune facture ne sera établie. La décision se change avec le statut en haut à droite.",
  },
};

const computedData = computed(() => ({
  ...textes[intervention.statut_facturation],
  canChoose: hasDecisionPermission.value && intervention.statut_facturation === A_CHOISIR,
  canPrepare: hasEditPermission.value && intervention.statut_facturation === A_FACTURER,
}));

const { isSubmitting, submit } = useSubmit();
const choisir = (statut) =>
  submit(
    () => interventionStore.updateStatutFacturation(intervention.id, statut),
    "Erreur lors de l'enregistrement de la décision de facturer",
    "Décision enregistrée",
  );
const preparer = () =>
  submit(() => facturationStore.addPreparation(), "Erreur lors de la préparation de la facture");
</script>

<template>
  <div class="row">
    <div class="col-lg-8 col-xl-6">
      <base-card :title="computedData.titre">
        <template #body>
          <p>{{ computedData.texte }}</p>
          <div v-if="computedData.canChoose" class="d-flex flex-wrap gap-2">
            <button
              type="button"
              class="btn btn-primary"
              :disabled="isSubmitting"
              @click="choisir(A_FACTURER)"
            >
              À facturer
            </button>
            <button
              type="button"
              class="btn btn-outline-secondary"
              :disabled="isSubmitting"
              @click="choisir(NON_FACTURE)"
            >
              Ne pas facturer
            </button>
          </div>
          <button
            v-if="computedData.canPrepare"
            type="button"
            class="btn btn-primary"
            :disabled="isSubmitting"
            @click="preparer"
          >
            Préparer la facture
          </button>
        </template>
      </base-card>
    </div>
  </div>
</template>
