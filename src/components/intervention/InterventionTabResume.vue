<script setup>
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { reactive, ref, watchEffect } from "vue";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useSubmit } from "../../composables/useSubmit.js";

const interventionStore = useInterventionStore();

const { id } = defineProps({
  id: {
    type: String,
    required: true,
  },
});

const loading = ref(true);
const form = reactive({
  description: "",
});

watchEffect(async () => {
  loading.value = true;
  await interventionStore.fetchIntervention(id);
  form.description = interventionStore.active.data.description;
  loading.value = false;
});

const hasEditPermission = useHasPermission(permissions.INTERVENTION.MODIFICATION);

const { errors, isSubmitting, submit } = useSubmit();
const save = async () => {
  await submit(
    () =>
      interventionStore.saveActiveIntervention({
        id,
        ...form,
      }),
    "Erreur lors de l'enregistrement",
    "Modifications enregistrées",
  );
};
</script>

<template>
  <div class="row">
    <div class="sm:col-12 xl:col-12">
      <base-card title="Résumé">
        <template #header>
          <button
            :disabled="isSubmitting"
            v-if="hasEditPermission"
            class="btn-solid theme-primary"
            @click.prevent="save"
          >
            Enregistrer
          </button>
        </template>
        <template #body>
          <label for="m-int-resume">Description</label>
          <textarea
            id="m-int-resume"
            v-model="form.description"
            :readonly="!hasEditPermission"
            class="form-control form-control-sm"
            rows="30"
            @blur="save"
          ></textarea>
        </template>
      </base-card>
    </div>
  </div>
</template>
