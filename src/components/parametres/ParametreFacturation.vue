<script setup>
import { computed, reactive } from "vue";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useEcritureCategorieStore } from "../../stores/comptabilite/EcritureCategorie.js";
import { useFacturationParamStore } from "../../stores/facturation/FacturationParam.js";
import { useTarifGrilleStore } from "../../stores/facturation/TarifGrille.js";
import { useSubmit } from "../../composables/useSubmit.js";

const compteStore = useCompteStore();
const ecritureCategorieStore = useEcritureCategorieStore();
const facturationParamStore = useFacturationParamStore();
const tarifGrilleStore = useTarifGrilleStore();

const form = reactive({
  montant_forfait: 400,
  delai_paiement: 30,
  tarif_grille_id: null,
  compte_id: null,
  ecriture_categorie_id: null,
  ...facturationParamStore.params,
});

const computedData = computed(() => ({
  // La grille déjà choisie reste proposée si elle a été désactivée
  grilles: tarifGrilleStore.liste.filter((g) => g.actif || g.id === form.tarif_grille_id),
  comptes: compteStore.liste.filter((c) => c.produit),
  categories: ecritureCategorieStore.liste,
}));

const { errors, isSubmitting, submit } = useSubmit();
const save = () =>
  submit(
    () => facturationParamStore.updateParams(form),
    "Erreur lors de l'enregistrement",
    "Modifications enregistrées",
  );
</script>

<template>
  <form @submit.prevent="save">
    <base-card title="Facturation des interventions">
      <template #header>
        <button :disabled="isSubmitting" type="submit" class="btn btn-primary">Enregistrer</button>
      </template>
      <template #body>
        <p class="text-body-secondary">
          L'adresse, l'IBAN et le logo imprimés sur les factures se règlent dans l'onglet
          <router-link :to="{ name: 'param-general' }">Général</router-link>.
        </p>
        <base-input
          v-model="form.montant_forfait"
          label="Montant du forfait"
          type="number"
          min="0"
          step="0.01"
          required
          :error="errors['montant_forfait']"
          class="mb-3"
        >
          <template #append-text>CHF</template>
        </base-input>
        <base-input
          v-model="form.delai_paiement"
          label="Délai de paiement"
          type="number"
          min="0"
          max="365"
          required
          :error="errors['delai_paiement']"
          class="mb-3"
        >
          <template #append-text>jours</template>
        </base-input>
        <base-select
          v-model="form.tarif_grille_id"
          label="Grille de tarifs par défaut"
          base-option="Aucune, facturation au forfait uniquement"
          :base-value="null"
          :options="computedData.grilles"
          :error="errors['tarif_grille_id']"
          class="mb-3"
        />
        <base-select
          v-model="form.compte_id"
          label="Compte de produit"
          display-key="label"
          required
          :options="computedData.comptes"
          :error="errors['compte_id']"
          class="mb-3"
        />
        <base-select
          v-model="form.ecriture_categorie_id"
          label="Catégorie comptable"
          required
          :options="computedData.categories"
          :error="errors['ecriture_categorie_id']"
        />
      </template>
    </base-card>
  </form>
</template>
