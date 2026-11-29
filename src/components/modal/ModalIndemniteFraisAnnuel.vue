<script setup>
import { computed, reactive } from "vue";
import { useFonctionStore } from "../../stores/sapeur/Fonction.js";
import { useImputationStore } from "../../stores/comptabilite/Imputation.js";
import { useModalStore } from "../../stores/common/Modal.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  ...data,
});
import { useUniteStore } from "../../stores/common/Unite.js";
import { useSubmit } from "../../composables/useSubmit.js";

const fonctionStore = useFonctionStore();
const imputationStore = useImputationStore();
const uniteStore = useUniteStore();

const fonctions = computed(() => fonctionStore.liste);
const unites = computed(() => uniteStore.liste);

const { closeModal } = useModalStore();

const save = async () => {
  const action = form?.id
    ? imputationStore.updateFraisIndemniteAnnuel
    : imputationStore.addFraisIndemniteAnnuel;
  const { ok } = await submit(() => action(form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">
        {{ form.id ? "Modifier" : "Ajouter" }}
        {{ form.type == "frais" ? "un frais annuel" : "une indemnité annuelle" }}
      </h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-select
        v-model="form.fonction_id"
        class="mb-3"
        :error="errors['fonction_id']"
        label="Fonction"
        display-key="nom"
        :options="fonctions"
        :required="true"
        disabled
      />
      <base-input
        v-model="form.montant"
        label="Montant"
        required
        :error="errors['montant']"
        class="mb-3"
      />
      <base-input
        v-model="form.quantite"
        label="Quantité"
        required
        :error="errors['quantite']"
        class="mb-3"
      />
      <base-select
        v-model="form.type_unite_id"
        :required="true"
        class="mb-3"
        :error="errors['type_unite_id']"
        label="Unité"
        display-key="unite"
        :options="unites"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
