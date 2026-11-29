<script setup>
import { computed, watchEffect } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";

const sapeurStore = useSapeurStore();

const activeSapeur = computed(() => sapeurStore.active.data);
const hasEditPermission = useHasPermission(permissions.SAPEUR.MODIFICATION);
const { errors, isSubmitting, submit } = useSubmit();

watchEffect(() => sapeurStore.fetchSapeur(sapeurStore.active.id));

const save = async () => {
  await submit(
    () => sapeurStore.saveActiveSapeur({ iban: activeSapeur.value.iban }),
    "Erreur lors de la sauvegarde",
    "Modification enregistrée",
  );
};
</script>

<template>
  <div class="row">
    <div class="col-12">
      <base-card title="Informations bancaires">
        <template #header>
          <button
            :disabled="isSubmitting"
            v-if="hasEditPermission"
            class="btn btn-primary"
            @click.prevent="save"
          >
            Enregistrer
          </button>
        </template>
        <template #body>
          <base-input
            v-model="activeSapeur.iban"
            label="IBAN"
            :readonly="!hasEditPermission"
            :error="errors['iban']"
            class="mb-3"
          />
        </template>
      </base-card>
    </div>
  </div>
</template>
