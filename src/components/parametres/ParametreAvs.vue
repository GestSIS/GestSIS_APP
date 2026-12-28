<script setup>
import { computed, ref } from "vue";
import { useAvsParamStore } from "../../stores/comptabilite/AvsParam.js";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useEcritureCategorieStore } from "../../stores/comptabilite/EcritureCategorie.js";
import { useImputationStore } from "../../stores/comptabilite/Imputation.js";
import { useSubmit } from "../../composables/useSubmit.js";

const avsParamStore = useAvsParamStore();
const compteStore = useCompteStore();
const ecritureCategorieStore = useEcritureCategorieStore();
const imputationStore = useImputationStore();
await imputationStore.fetchFraisIndemnitesTypes();

const listeCompte = computed(() => compteStore.liste);
const listeCategorie = computed(() => ecritureCategorieStore.liste);
const avsParams = computed(() => avsParamStore.params);

const { errors, isSubmitting, submit } = useSubmit();
const params = ref({
  taux_avs: null,
  taux_ac: null,
  taux_af: null,
  taux_formation_professionnelle: null,
  taux_frais_administration: null,
  franchise_avs: null,
  franchise_imposition: null,
  franchise_imposition_cantonale: null,
  compte_id: null,
});

params.value = avsParams.value ? avsParams.value : params.value;

const save = async () => {
  await submit(
    () => avsParamStore.updateAvsParams(params.value),
    "Erreur lors de l'enregistrement",
    "Modifications enregistrées",
  );
};
</script>

<template>
  <div class="row">
    <div class="col-12">
      <base-card title="Côtisations sociales">
        <template #header>
          <button :disabled="isSubmitting" type="button" class="btn btn-primary" @click="save">
            Enregistrer
          </button>
        </template>
        <template #body>
          <base-input v-model="params.taux_avs" :error="errors['taux_avs']" class="mb-3">
            <template #label>
              Taux AVS/AI/APG<font-awesome-icon
                v-tooltip.bottom="{
                  content: 'Taux disponible dans le memento AVS 2.01',
                  html: true,
                }"
                class="ms-1"
                :icon="['far', 'question-circle']"
              />
            </template>
          </base-input>
          <base-input v-model="params.taux_ac" :error="errors['taux_ac']" class="mb-3">
            <template #label>
              Taux AC<font-awesome-icon
                v-tooltip.bottom="{
                  content: 'Taux disponible dans le memento AC 2.08',
                  html: true,
                }"
                class="ms-1"
                :icon="['far', 'question-circle']"
              />
            </template>
          </base-input>
          <base-input v-model="params.taux_af" :error="errors['taux_af']" class="mb-3">
            <template #label>
              Taux allocations familiales<font-awesome-icon
                v-tooltip.bottom="{
                  content:
                    'À charge de l\'employeur, sur le salaire soumis à l\'AVS. Y inclure les autres contributions cantonales sur les salaires (ex. Vaud : accueil de jour, PC Famille).',
                  html: true,
                }"
                class="ms-1"
                :icon="['far', 'question-circle']"
              />
            </template>
          </base-input>
          <base-input
            v-model="params.taux_formation_professionnelle"
            :error="errors['taux_formation_professionnelle']"
            class="mb-3"
          >
            <template #label>
              Taux formation professionnelle<font-awesome-icon
                v-tooltip.bottom="{
                  content: 'Ex. Jura : Fonds de soutien à la formation professionnelle (FSFP).',
                  html: true,
                }"
                class="ms-1"
                :icon="['far', 'question-circle']"
              />
            </template>
          </base-input>
          <base-input
            v-model="params.taux_frais_administration"
            :error="errors['taux_frais_administration']"
            class="mb-3"
          >
            <template #label>
              Taux frais d'administration AVS<font-awesome-icon
                v-tooltip.bottom="{
                  content:
                    'Calculé sur les cotisations AVS/AI/APG (pas sur le salaire), selon votre caisse de compensation.',
                  html: true,
                }"
                class="ms-1"
                :icon="['far', 'question-circle']"
              />
            </template>
          </base-input>
          <base-input
            v-model="params.franchise_avs"
            label="Franchise AVS"
            :error="errors['franchise_avs']"
            class="mb-3"
          />
          <base-input
            v-model="params.franchise_imposition"
            label="Franchise imposition fédéral"
            :error="errors['franchise_imposition']"
            class="mb-3"
          />
          <base-input
            v-model="params.franchise_imposition_cantonale"
            label="Franchise imposition cantonale"
            :error="errors['franchise_imposition_cantonale']"
            class="mb-3"
          />
          <base-select
            v-model="params.compte_id"
            class="mb-3"
            :error="errors['compte_id']"
            label="Compte"
            :options="listeCompte.map((c) => ({ ...c, designation: c?.label }))"
          />
          <base-select
            v-model="params.ecriture_categorie_id"
            class="mb-3"
            :error="errors['ecriture_categorie_id']"
            label="Catégorie comptable"
            :options="listeCategorie"
          />
        </template>
      </base-card>
    </div>
  </div>
</template>
