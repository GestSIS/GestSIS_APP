<script setup>
import { ref, watchEffect } from "vue";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import InterventionAncienMateriel from "./InterventionAncienMateriel.vue";
import InterventionMateriel from "./InterventionMateriel.vue";
import InterventionVehicule from "./InterventionVehicule.vue";

const { id } = defineProps({
  id: {
    type: String,
    required: true,
  },
});

const interventionStore = useInterventionStore();

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await interventionStore.fetchInterventionMateriels(id);
  loading.value = false;
});
</script>

<template>
  <div class="row">
    <div class="col-xs-12 col-lg-6">
      <intervention-ancien-materiel :loading="loading" />
      <intervention-materiel :loading="loading" />
    </div>
    <intervention-vehicule :id="id" />
  </div>
</template>
