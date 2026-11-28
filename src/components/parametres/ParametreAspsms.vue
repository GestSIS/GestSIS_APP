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

const awn = useNotification();
const save = async () => {
  if (params.value.password === "********") {
    awn.success("Modifications enregistrées");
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
    <div class="col-12 xl:col-6">
      <base-card title="ASPSMS">
        <template #header>
          <button
            :disabled="isSubmitting"
            type="button"
            class="btn-solid theme-primary"
            @click="save"
          >
            Enregistrer
          </button>
        </template>
        <template #body>
          <div class="mb-5">
            <label for="user">Utilisateur</label>
            <input
              id="username"
              v-model="params.username"
              type="text"
              class="form-control form-control-sm"
              :class="{ 'is-invalid': errors['username'] }"
            />
          </div>
          <div class="mb-5">
            <label for="password">Mot de passe</label>
            <input
              id="password"
              v-model="params.password"
              type="password"
              class="form-control form-control-sm"
              :class="{ 'is-invalid': errors['password'] }"
            />
          </div>
          <div class="mb-5">
            <label for="credit">Crédit actuel</label>
            <input
              id="credit"
              type="number"
              readonly
              :value="credit"
              class="form-control form-control-sm"
              :class="{ 'is-invalid': creditError }"
            />
            <div v-if="creditError" class="invalid-feedback">{{ creditError }}</div>
          </div>
          <div class="mb-5">
            <a href="https://www.aspsms.com/en/login/" target="_blank" rel="noopener noreferrer"
              >Recharger des crédits</a
            >
          </div>
        </template>
      </base-card>
    </div>
  </div>
</template>
