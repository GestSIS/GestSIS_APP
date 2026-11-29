<script setup>
import { computed, ref } from "vue";
import { useExcuseParamStore } from "../../stores/exercice/ExcuseParam.js";
import { useSubmit } from "../../composables/useSubmit.js";

const excuseParamStore = useExcuseParamStore();
await excuseParamStore.fetchParams();

const excuseParams = computed(() => excuseParamStore.params);

const { errors, isSubmitting, submit } = useSubmit();
const params = ref({
  actif: false,
  delai_excuse: null,
  email_rappel: false,
  texte_email_rappel: "",
  ...excuseParams.value,
});

const save = async () => {
  await submit(
    () => excuseParamStore.updateExcuseParams(params.value),
    "Erreur lors de l'enregistrement",
    "Modifications enregistrées",
  );
};
</script>

<template>
  <div class="row">
    <div class="col-12">
      <base-card title="Paramètres pour excuses">
        <template #header>
          <button :disabled="isSubmitting" type="button" class="btn btn-primary" @click="save">
            Enregistrer
          </button>
        </template>
        <template #body>
          <base-checkbox v-model="params.actif" switch class="mb-3">
            <template #label>
              Activer le module excuse<font-awesome-icon
                v-tooltip.bottom="{
                  content: 'Les utilisateurs pourront saisir des excuses individuelles',
                }"
                class="ms-1"
                :icon="['far', 'question-circle']"
              />
            </template>
          </base-checkbox>
          <base-input
            v-model="params.delai_excuse"
            type="number"
            :error="errors['delai_excuse']"
            class="mb-3"
          >
            <template #label>
              Délai pour excuse [Jour]<font-awesome-icon
                v-tooltip.bottom="{
                  content: 'Nb jour disponible pour s\'excuser à partir de l\'exercice',
                }"
                class="ms-1"
                :icon="['far', 'question-circle']"
              />
            </template>
          </base-input>
        </template>
      </base-card>
    </div>
  </div>
</template>
