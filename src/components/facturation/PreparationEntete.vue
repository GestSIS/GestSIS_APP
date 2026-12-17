<script setup>
import { computed, reactive } from "vue";
import PreparationTarification from "./PreparationTarification.vue";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useInterventionFacturationStore } from "../../stores/facturation/InterventionFacturation.js";

const { intervention, preparation } = defineProps({
  intervention: { type: Object, required: true },
  preparation: { type: Object, required: true },
});

const compteStore = useCompteStore();
const facturationStore = useInterventionFacturationStore();
const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);

const form = reactive({
  debiteur: preparation.debiteur,
  reference_debiteur: preparation.reference_debiteur,
  remarque: preparation.remarque,
  compte_id: preparation.compte_id,
  delai_paiement: preparation.delai_paiement,
});

const computedData = computed(() => ({
  comptes: compteStore.liste.filter((c) => c.produit),
  reprises: [
    { label: "Reprendre le propriétaire", debiteur: intervention.proprietaire },
    { label: "Reprendre le responsable", debiteur: intervention.responsable },
  ].filter((r) => r.debiteur),
}));

const { errors, isSubmitting, submit } = useSubmit();
const save = () => submit(() => facturationStore.updatePreparation({ ...form }));
const reprendre = (debiteur) => {
  form.debiteur = debiteur;
  return save();
};
</script>

<template>
  <base-card title="Facture">
    <template #header>
      <preparation-tarification :preparation="preparation" />
    </template>
    <template #body>
      <div class="row g-3">
        <div class="col-md-4">
          <base-textarea
            v-model="form.debiteur"
            label="Facturer à"
            rows="4"
            maxlength="1000"
            :disabled="!hasEditPermission"
            :error="errors['debiteur']"
            @change="save"
          />
          <div v-if="hasEditPermission" class="d-flex flex-wrap gap-2 mt-2">
            <button
              v-for="r in computedData.reprises"
              :key="r.label"
              type="button"
              class="btn btn-sm btn-outline-primary"
              :disabled="isSubmitting"
              @click="reprendre(r.debiteur)"
            >
              {{ r.label }}
            </button>
          </div>
        </div>
        <div class="col-md-4">
          <base-input
            v-model="form.reference_debiteur"
            label="Référence du débiteur"
            maxlength="255"
            :disabled="!hasEditPermission"
            :error="errors['reference_debiteur']"
            class="mb-3"
            @change="save"
          />
          <base-input
            v-model="form.remarque"
            label="Remarque"
            placeholder="Imprimée sur la facture"
            maxlength="255"
            :disabled="!hasEditPermission"
            :error="errors['remarque']"
            @change="save"
          />
        </div>
        <div class="col-md-4">
          <base-select
            v-model="form.compte_id"
            label="Compte"
            display-key="label"
            :options="computedData.comptes"
            :disabled="!hasEditPermission"
            :error="errors['compte_id']"
            class="mb-3"
            @change="save"
          />
          <base-input
            v-model="form.delai_paiement"
            label="Délai de paiement"
            type="number"
            min="0"
            max="365"
            :disabled="!hasEditPermission"
            :error="errors['delai_paiement']"
            @change="save"
          >
            <template #append-text>jours</template>
          </base-input>
        </div>
      </div>
    </template>
  </base-card>
</template>
