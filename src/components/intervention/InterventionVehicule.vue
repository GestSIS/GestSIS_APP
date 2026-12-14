<script setup>
import { computed, ref, watchEffect } from "vue";
import { useSubmit } from "../../composables/useSubmit.js";
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useVehiculeStore } from "../../stores/intervention/Vehicule.js";

const interventionStore = useInterventionStore();
const vehiculeStore = useVehiculeStore();

vehiculeStore.fetchVehicules();

const { id } = defineProps({
  id: {
    type: String,
    required: true,
  },
});

const selected = ref({});
// Heures et km en cours de saisie, par vehicule_id
const engagements = ref({});
const loading = ref(true);

const syncEngagements = () => {
  engagements.value = Object.fromEntries(
    interventionStore.active.vehicules.map(({ id, vehicule_id, heures_engagement, km }) => [
      vehicule_id,
      { id, heures_engagement, km },
    ]),
  );
};

watchEffect(async () => {
  loading.value = true;
  await interventionStore.fetchInterventionVehicules(id);
  selected.value = Object.fromEntries(
    interventionStore.active.vehicules.map((v) => [v.vehicule_id, true]),
  );
  syncEngagements();
  loading.value = false;
});

const vehicules = computed(() =>
  vehiculeStore.liste.filter(
    (v) =>
      (v.supprime_le === null && v.disponible_intervention) ||
      interventionStore.active.vehicules.find((vi) => vi.vehicule_id === v.id),
  ),
);
const hasEditPermission = useHasPermission(permissions.INTERVENTION.MODIFICATION);

// Les cases sont désactivées pendant l'envoi : aucun clic ne peut être ignoré par useSubmit.
const { isSubmitting, submit } = useSubmit();

const editVehicule = async (vehiculeId) => {
  const present = selected.value[vehiculeId];
  const event = present ? "addInterventionVehicules" : "removeInterventionVehicules";

  const { ok } = await submit(
    () => interventionStore[event](id, [vehiculeId]),
    "Erreur lors de l'enregistrement",
    "Modifications enregistrées",
  );
  if (!ok) {
    // Rien n'a été enregistré : la case revient à son état précédent.
    selected.value[vehiculeId] = !present;
  }
  syncEngagements();
};

// Pendant l'envoi les champs sont en lecture seule et non désactivés, pour garder le focus.
const editEngagement = async (vehiculeId) => {
  const { id: engagementId, heures_engagement, km } = engagements.value[vehiculeId];
  await submit(
    () =>
      interventionStore.editInterventionVehicules(id, [
        {
          id: engagementId,
          heures_engagement: heures_engagement === "" ? null : heures_engagement,
          km: km === "" ? null : km,
        },
      ]),
    "Erreur lors de l'enregistrement",
    "Modifications enregistrées",
  );
  // En cas d'échec, les champs reviennent aux valeurs enregistrées.
  syncEngagements();
};

const fields = [
  {
    title: "Véhicule",
    key: "designation",
  },
  {
    title: "Présent",
    key: "id",
    slot: "check",
    columnClass: "ps-4",
  },
  { title: "Utilisation", slot: "heures" },
  { title: "Déplacement", slot: "km" },
];
</script>

<template>
  <div class="col-xs-12 col-lg-6">
    <base-card title="Véhicules">
      <template #body-table>
        <base-table
          :loading="loading"
          :data="vehicules"
          :fields="fields"
          no-data="Aucun véhicule de disponible pour votre SIS, ajoutez-en dans configuration."
        >
          <template #check="{ rowData }">
            <base-checkbox
              :aria-label="`${rowData.designation} présent`"
              v-model="selected[rowData.id]"
              :disabled="!hasEditPermission || isSubmitting"
              @change="editVehicule(rowData.id)"
            />
          </template>
          <template #heures="{ rowData }">
            <base-input
              v-if="engagements[rowData.id]"
              v-model="engagements[rowData.id].heures_engagement"
              :aria-label="`Heures d'engagement de ${rowData.designation}`"
              type="number"
              min="0"
              step="0.25"
              :disabled="!hasEditPermission"
              :readonly="isSubmitting"
              @change="editEngagement(rowData.id)"
            >
              <template #append-text> h </template>
            </base-input>
          </template>
          <template #km="{ rowData }">
            <base-input
              v-if="engagements[rowData.id]"
              v-model="engagements[rowData.id].km"
              :aria-label="`Km de ${rowData.designation}`"
              type="number"
              min="0"
              step="0.1"
              :disabled="!hasEditPermission"
              :readonly="isSubmitting"
              @change="editEngagement(rowData.id)"
            >
              <template #append-text> km </template>
            </base-input>
          </template>
        </base-table>
      </template>
    </base-card>
  </div>
</template>
