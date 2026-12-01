<script setup>
import { computed, ref, watch } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useAspsmsParamStore } from "../../stores/sms/AspsmsParam.js";
import { useSubmit } from "../../composables/useSubmit.js";

const aspsmsParamStore = useAspsmsParamStore();

const { errors, isSubmitting, submit } = useSubmit();
const params = ref({
  username: null,
  password: null,
});

const aspsmsParams = computed(() => aspsmsParamStore.params);
const credit = computed(() => aspsmsParamStore.credit);
const creditError = computed(() => aspsmsParamStore.creditError);

watch(aspsmsParams, (value) => {
  if (value && value?.username && value?.password) {
    params.value = value;
  }
});

params.value = aspsmsParams.value ? aspsmsParams.value : params.value;

const notify = useNotification();
const save = async () => {
  if (params.value.password === "********") {
    notify.success("Modifications enregistrées");
    return;
  }
  await submit(
    () => aspsmsParamStore.updateAspsmsParams({ ...params.value }),
    "Erreur lors de l'enregistrement",
    "Modifications enregistrées",
  );
};
</script>

<template>
  <div class="row">
    <div class="col-12 col-xl-6">
      <base-card title="ASPSMS">
        <template #header>
          <button :disabled="isSubmitting" type="button" class="btn btn-primary" @click="save">
            Enregistrer
          </button>
        </template>
        <template #body>
          <base-input
            v-model="params.username"
            label="Utilisateur"
            autocomplete="off"
            :error="errors['username']"
            class="mb-3"
          />
          <base-input
            v-model="params.password"
            label="Mot de passe"
            type="password"
            autocomplete="off"
            :error="errors['password']"
            class="mb-3"
          />
          <base-input
            :model-value="credit"
            label="Crédit actuel"
            type="number"
            readonly
            :error="creditError"
            class="mb-3"
          />
          <div class="mb-3">
            <a href="https://www.aspsms.com/en/login/" target="_blank" rel="noopener noreferrer"
              >Recharger des crédits</a
            >
          </div>
        </template>
      </base-card>
    </div>
  </div>
</template>
