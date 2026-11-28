<script setup>
import { computed, reactive, ref } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useEcritureCategorieStore } from "../../stores/comptabilite/EcritureCategorie.js";
import { useImputationStore } from "../../stores/comptabilite/Imputation.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useSubmit } from "../../composables/useSubmit.js";

const compteStore = useCompteStore();
const ecritureCategorieStore = useEcritureCategorieStore();
const imputationStore = useImputationStore();
const uniteStore = useUniteStore();

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  fonctions: [],
  ...data,
});
const base = ref([]);
const columns = ref([]);

// Calcul des différentes combinaisons existantes
const configurations = new Set(
  data?.fonctions?.filter((f) => f.fonction_id)?.map((f) => f.type + " " + f.compte_id) || [],
);
columns.value = Object.fromEntries(
  [...configurations]
    .map((e) => [e, e.split(" ")])
    .map(([index, e]) => [
      index,
      {
        type: e[0],
        compte_id: e[1],
        fonctions: {},
      },
    ]),
);

data?.fonctions
  ?.filter((f) => f.fonction_id)
  ?.forEach((f) => {
    columns.value[f.type + " " + f.compte_id].fonctions[f.fonction_id] = f.tarif;
  });

base.value = data?.fonctions?.filter((f) => !f.fonction_id) || [];
if (!base.value.length) {
  // Ajout d'un revenu de base de type solde
  base.value.push({
    type: 1,
    id: null,
    tarif: null,
    compte_id: null,
    fonction_id: null,
    type_unite_id: null,
  });
}

const { closeModal } = useModalStore();
const awn = useNotification();

const unites = computed(() =>
  uniteStore.liste.filter((u) => new Set([1, 5, 6]).has(parseInt(u.id))),
);
const comptes = computed(() => compteStore.liste);
const categories = computed(() => ecritureCategorieStore.liste);

const ajoutType = () => {
  base.value.push({
    type: 1,
    tarif: null,
    compte_id: null,
    fonction_id: null,
    type_unite_id: null,
  });
};
const supprimerType = (i) => {
  base.value.splice(i, 1);
};
const save = async () => {
  errors.value = {};

  // Contrôle qu'aucune colonne n'est dupliquée
  const baseSet = new Set(base.value.map((e) => e.type + " " + e.compte_id));
  if (baseSet.size != base.value.length) {
    awn.alert("Erreur, la même combinaison 'type' & 'compte' est utilisé à plusieurs reprises.");
    return;
  }

  // Contrôle des données de base
  base.value.forEach((e, i) => {
    if (!e.type) errors.value["base-type" + i] = true;
    if (!e.compte_id) errors.value["base-compte" + i] = true;
    if (!e.tarif || e.tarif < 0) errors.value["base-tarif" + i] = true;
    if (!e.type_unite_id || e.type_unite_id <= 0) errors.value["base-unite" + i] = true;
  });

  // Return en cas d'erreurs
  if (Object.keys(errors.value).length > 0) {
    return;
  }

  // Generate data
  const fonctions = [...base.value];

  const indemnite = {
    ...form,
    fonctions,
  };

  const { ok } = await submit(() =>
    ((indemnite.id || 0) === 0
      ? imputationStore.addIndemniteCours
      : imputationStore.updateIndemniteCours)(indemnite),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} une indemnité pour cours</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
      <div class="row">
        <div
          :class="{
            'col-6': form.par_fonction,
            'col-12': !form.par_fonction,
          }"
        >
          <div class="mb-5">
            <label for="designation">Désignation</label>
            <input
              id="designation"
              v-model="form.designation"
              required
              type="text"
              class="form-control form-control-sm"
              :class="{ 'is-invalid': errors['designation'] }"
            />
          </div>
          <div class="mb-5">
            <table class="table table-sm">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Tarif</th>
                  <th>Unité</th>
                  <th>Compte</th>
                  <th v-if="base.length > 1"></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(indemnite, i) in base" :key="indemnite.id ?? `new-${i}`">
                  <td class="col-2">
                    <base-select
                      v-model="base[i].type"
                      :required="true"
                      :class="{ 'is-invalid': errors['base-type' + i] }"
                      :options="[
                        { id: 1, designation: 'Solde' },
                        { id: 2, designation: 'Indemnite' },
                        { id: 3, designation: 'Frais forfaitaire' },
                        { id: 4, designation: 'Frais effectif' },
                      ]"
                    />
                  </td>
                  <td class="col-2">
                    <input
                      id="tarif"
                      v-model="base[i].tarif"
                      required
                      type="text"
                      class="form-control form-control-sm"
                      :class="{ 'is-invalid': errors['base-tarif' + i] }"
                    />
                  </td>
                  <td class="col-2">
                    <base-select
                      v-model="base[i].type_unite_id"
                      :required="true"
                      :class="{ 'is-invalid': errors['base-unite' + i] }"
                      display-key="unite"
                      :options="unites"
                    />
                  </td>
                  <td class="col-6">
                    <base-select
                      v-model="base[i].compte_id"
                      :required="true"
                      :class="{ 'is-invalid': errors['base-compte' + i] }"
                      display-key="label"
                      :options="comptes"
                    />
                  </td>
                  <td v-if="base.length > 1" class="text-center">
                    <button
                      aria-label="Supprimer"
                      type="button"
                      class="btn-outline theme-danger border-0"
                      @click="supprimerType(i)"
                    >
                      <font-awesome-icon :icon="['far', 'trash-alt']" />
                    </button>
                  </td>
                </tr>
                <tr>
                  <td :colspan="base.length > 1 ? 6 : 5">
                    <button type="button" class="btn-outline theme-primary" @click="ajoutType()">
                      Ajouter
                      <font-awesome-icon size="1x" :icon="['far', 'plus-square']" />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <base-select
            v-model="form.ecriture_categorie_id"
            class="mb-5"
            :class="{ 'is-invalid': errors['ecriture_categorie_id'] }"
            :options="categories"
            label="Catégorie comptable"
          />
        </div>
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
