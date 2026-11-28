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
            <div class="form-field">
              <div class="switch">
                <input
                  role="switch"
                  switch
                  id="module-excuse"
                  v-model="params.actif"
                  type="checkbox"
                />
              </div>
              <label for="module-excuse"
                >Activer le module excuse<font-awesome-icon
                  v-tooltip.bottom="{
                    content: 'Les utilisateurs pourront saisir des excuses individuelles',
                  }"
                  class="ms-1"
                  :icon="['far', 'question-circle']"
              /></label>
            </div>
          </div>
          <div class="mb-5">
            <label for="delai_excuse"
              >Délai pour excuse [Jour]<font-awesome-icon
                v-tooltip.bottom="{
                  content: 'Nb jour disponible pour s\'excuser à partir de l\'exercice',
                }"
                class="ms-1"
                :icon="['far', 'question-circle']"
            /></label>
            <input
              id="delai_excuse"
              v-model="params.delai_excuse"
              type="number"
              class="form-control form-control-sm"
              :class="{ 'is-invalid': errors['delai_excuse'] }"
            />
          </div>
          <!-- <base-checkbox
            v-model="params.email_rappel"
            class="mb-5"
            label="Envoyer email si non excusé"
          />
          <div class="mb-5">
            <label for="texte_email_rappel"
              >Email rappel<font-awesome-icon
                v-tooltip.bottom="{
                  content: 'Envoyer un email de rappel pour demande d\'excuse',
                }"
                class="ms-1"
                :icon="['far', 'question-circle']"
            /></label>
            <textarea
              id="texte_email_rappel"
              v-model="params.texte_email_rappel"
              type="text"
              class="form-control form-control-sm"
              :class="{ 'is-invalid': errors['taux_ac'] }"
            />
          </div> -->
        </template>
      </base-card>
    </div>
  </div>
</template>
