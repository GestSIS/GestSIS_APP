<script setup>
import { computed, reactive, ref } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useTravailTypeStore } from "../../stores/travail/TravailType.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useTravailStore } from "../../stores/travail/Travail.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { STATUT } from "../../tools/sapeur.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const uniteStore = useUniteStore();
const travailTypeStore = useTravailTypeStore();
const sapeurStore = useSapeurStore();

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  exercice_comptable_id: null,
  ...data,
  sapeurs: [{ sapeur_id: data?.sapeur_id ?? null, quantite: data?.quantite ?? null }],
});
const initialQuantite = ref(data.quantite);

const unites = computed(() => uniteStore.liste);
const travailTypes = computed(() => travailTypeStore.liste);
const sapeurs = computed(() =>
  sapeurStore.liste.filter(
    (s) => s.statut_sapeur === STATUT.ACTIF || s.statut_civil === STATUT.ACTIF,
  ),
);

const { closeModal } = useModalStore();

const review = async (accepte) => {
  const { ok } = await submit(() => useTravailStore().reviewTravail({ ...form, accepte }));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="review(true)">
    <div class="modal-header">
      <h5 class="modal-title">Revue du travail</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-select
        v-model="form.travail_type_id"
        class="mb-3"
        :options="travailTypes"
        label="Travail"
        disabled
      />
      <base-input v-model="form.designation" label="Désignation" disabled class="mb-3" />
      <div class="row">
        <div class="col-6">
          <base-input v-model="form.date" label="Date" type="date" disabled class="mb-3" />
        </div>
        <div class="col-6">
          <base-select
            v-model="form.sapeur_id"
            class="mb-3"
            label="Sapeur"
            display-key="nom_prenom"
            :options="sapeurs"
            disabled
          />
        </div>
      </div>
      <base-input v-model="form.quantite" label="Quantité" type="number" step=".01" min="0">
        <template #append-text>
          {{
            unites.find(
              (u) => u.id == travailTypes.find((t) => t.id == form.travail_type_id)?.type_unite_id,
            )?.unite
          }}
        </template>
      </base-input>
      <div class="row">
        <div class="col-6">
          <base-select
            v-model="form.auteur_id"
            class="mb-3"
            label="Saisie par"
            display-key="nom_prenom"
            :options="sapeurs"
            disabled
          />
        </div>
        <div class="col-6">
          <base-input v-model="form.date_demande" label="Le" type="date" disabled class="mb-3" />
        </div>
      </div>
      <base-textarea
        v-model="form.justification"
        label="Justification"
        autofocus
        placeholder="(optionnel)"
        :required="initialQuantite != form.quantite"
        :error="errors['justification']"
        class="mb-3"
      />
      <div class="row">
        <div class="col-6">
          <button :disabled="isSubmitting" type="submit" class="btn btn-primary col-12">
            Accepter
          </button>
        </div>
        <div class="col-6">
          <button
            :disabled="isSubmitting"
            type="button"
            class="btn btn-danger col-12"
            @click="review(false)"
          >
            Refuser
          </button>
        </div>
      </div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-outline-secondary" @click="closeModal()">Annuler</button>
    </div>
  </form>
</template>
