<script setup>
import { computed, reactive } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { NATURE_MUTATION } from "../../tools/sapeur.js";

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

const localiteStore = useLocaliteStore();
const sapeurStore = useSapeurStore();
const exerciceComptableStore = useExerciceComptableStore();

//Chargement de données en prévision de la fin de service
sapeurStore.fetchSapeurExercices({
  sapeurId: sapeurStore.active.id,
  exerciceComptableId: exerciceComptableStore.activeId,
});
sapeurStore.fetchSapeurGroupes(sapeurStore.active.id);
sapeurStore.fetchSapeurFonctions(sapeurStore.active.id);

const localites = computed(() => localiteStore.liste);

const finDeService = computed(() => form.action == "finService");
const estCivile = computed(() => form.nature === NATURE_MUTATION.CIVIL);

// Une date de fin vient d'être ajoutée si la mutation n'en avait pas auparavant
const sortieAjoutee = computed(() => !!form.sortie && !data.sortie);

const { closeModal, showModal } = useModalStore();

// Après l'enregistrement : si une sortie a été ajoutée et que le sapeur a des
// groupes, exercices ou fonctions, on propose de les désactiver.
const onSaved = () => {
  errors.value = {};

  if (
    sortieAjoutee.value &&
    sapeurStore.active.groupes.length +
      sapeurStore.active.exercices.length +
      sapeurStore.active.fonctions.length >
      0
  ) {
    showModal({
      component: "ModalMutationDesactivation",
      data: { sortie: form.sortie },
    });
  } else {
    closeModal();
  }
};

const save = async () => {
  const action = (form.id || 0) === 0 ? sapeurStore.addMutation : sapeurStore.editMutation;
  const { ok } = await submit(() => action(form));
  if (ok) {
    onSaved();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">
        {{ form.id ? "Modifier" : "Ajouter" }}
        {{ estCivile ? "une incorporation civile" : "une mutation" }}
      </h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input
        :class="{ 'd-none': finDeService }"
        v-model="form.incorporation"
        label="Incorporation"
        required
        type="date"
        :error="errors['incorporation']"
        class="mb-3"
      />
      <base-input
        v-model="form.sortie"
        :label="estCivile ? 'Fin' : 'Fin de service'"
        type="date"
        :error="errors['sortie']"
        class="mb-3"
      />
      <base-select
        v-model="form.localite_id"
        :required="true"
        class="mb-3"
        :class="{ 'd-none': finDeService }"
        :error="errors['localite_id']"
        label="Localité"
        :options="localites"
      />
      <base-input v-model="form.motif" label="Motif" :error="errors['motif']" class="mb-3" />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
