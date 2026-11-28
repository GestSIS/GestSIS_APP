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
    <div class="dialog-header">
      <h5 class="dialog-title">Revue du travail</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
      <base-select
        v-model="form.travail_type_id"
        class="mb-5"
        :options="travailTypes"
        label="Travail"
        disabled
      />
      <div class="mb-5">
        <label for="designation">Désignation</label>
        <input
          id="designation"
          v-model="form.designation"
          type="text"
          class="form-control form-control-sm"
          disabled
        />
      </div>
      <div class="row">
        <div class="col-6">
          <div class="mb-5">
            <label for="date">Date</label>
            <input
              id="date"
              v-model="form.date"
              type="date"
              class="form-control form-control-sm"
              disabled
            />
          </div>
        </div>
        <div class="col-6">
          <base-select
            v-model="form.sapeur_id"
            class="mb-5"
            label="Sapeur"
            display-key="nom_prenom"
            :options="sapeurs"
            disabled
          />
        </div>
      </div>
      <label for="quantite">Quantité</label>
      <div class="input-group input-group-sm mb-5">
        <input
          id="quantite"
          v-model="form.quantite"
          name="quantite"
          type="number"
          step=".01"
          min="0"
          class="form-control form-control-sm"
        />
        <span class="input-group-text">
          {{
            unites.find(
              (u) => u.id == travailTypes.find((t) => t.id == form.travail_type_id)?.type_unite_id,
            )?.unite
          }}</span
        >
      </div>
      <div class="row">
        <div class="col-6">
          <base-select
            v-model="form.auteur_id"
            class="mb-5"
            label="Saisie par"
            display-key="nom_prenom"
            :options="sapeurs"
            disabled
          />
        </div>
        <div class="col-6">
          <div class="mb-5">
            <label for="date">Le</label>
            <input
              id="date"
              v-model="form.date_demande"
              type="date"
              class="form-control form-control-sm"
              disabled
            />
          </div>
        </div>
      </div>
      <div class="mb-5">
        <label for="justification">Justification</label>
        <textarea
          id="justification"
          v-model="form.justification"
          autofocus
          class="form-control form-control-sm"
          placeholder="(optionnel)"
          :required="initialQuantite != form.quantite"
        ></textarea>
        <label v-if="initialQuantite != form.quantite" class="fg-danger"
          ><em>Quantité modifiée, justifiez ce changement pour plus de transparence</em></label
        >
      </div>

      <div class="row">
        <div class="col-6">
          <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary col-12">
            Accepter
          </button>
        </div>
        <div class="col-6">
          <button
            :disabled="isSubmitting"
            type="button"
            class="btn-solid theme-danger col-12"
            @click="review(false)"
          >
            Refuser
          </button>
        </div>
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-outline theme-secondary" @click="closeModal()">
        Annuler
      </button>
    </div>
  </form>
</template>
