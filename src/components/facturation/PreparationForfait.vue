<script setup>
import { reactive } from "vue";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useInterventionFacturationStore } from "../../stores/facturation/InterventionFacturation.js";

const { preparation } = defineProps({
  preparation: { type: Object, required: true },
});

const facturationStore = useInterventionFacturationStore();
const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);

const form = reactive({
  designation_forfait: preparation.designation_forfait,
  montant_forfait: preparation.montant_forfait,
});

const { errors, submit } = useSubmit();
const save = () => submit(() => facturationStore.updatePreparation({ ...form }));
</script>

<template>
  <base-card title="Forfait">
    <template #body>
      <div class="row g-3">
        <base-input
          v-model="form.designation_forfait"
          label="Désignation"
          maxlength="255"
          :disabled="!hasEditPermission"
          :error="errors['designation_forfait']"
          class="col-md-9"
          @change="save"
        />
        <base-input
          v-model="form.montant_forfait"
          label="Montant"
          type="number"
          min="0"
          step="0.01"
          :disabled="!hasEditPermission"
          :error="errors['montant_forfait']"
          class="col-md-3"
          @change="save"
        >
          <template #append-text>CHF</template>
        </base-input>
      </div>
    </template>
  </base-card>
</template>
