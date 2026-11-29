<script setup>
import { computed, reactive, ref } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useExcuseTypeStore } from "../../stores/exercice/ExcuseType.js";
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";

const { callback, data } = defineProps({
  callback: {
    type: Function,
    default: () => {},
  },
  data: {
    type: Object,
    default: () => {},
  },
});

const errors = ref({});
const form = reactive({
  remarque: "",
  excuse_type_id: null,
  excuse_statut: 0,
  justification: "",
  ...data,
});

const excuseTypeStore = useExcuseTypeStore();
const listeExcuseTypes = computed(() => excuseTypeStore.liste);
const hasValidationPermission = useHasPermission(permissions.EXERCICE.VALIDATION);

const { closeModal } = useModalStore();

const close = () => {
  (callback(null) ?? Promise.resolve()).then((close) => {
    if (close ?? true) {
      closeModal();
    }
  });
};

const save = () => {
  (callback(form) ?? Promise.resolve()).then((close) => {
    if (close ?? true) {
      closeModal();
    }
  });
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">Sélectionner une excuse</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="close"></button>
    </div>
    <div class="modal-body">
      <p v-if="form.date_excuse" class="text-muted small">
        Excuse saisie le {{ new Date(form.date_excuse).toLocaleString("fr-CH").slice(0, -3) }}
      </p>
      <base-select
        v-model="form.excuse_type_id"
        :required="true"
        class="mb-3"
        :error="errors['excuse_type_id']"
        :options="listeExcuseTypes"
        label="Excuse type"
      />
      <base-input v-model="form.remarque" :error="errors['remarque']" class="mb-3">
        <template #label> Raison <em>(optionnel)</em> </template>
      </base-input>
      <base-input-file v-model="form.justificatif_file" accept="application/pdf" class="mb-3">
        <template #label>Justificatif <em>(optionnel)</em></template>
      </base-input-file>
      <base-select
        v-if="hasValidationPermission"
        v-model="form.excuse_statut"
        :required="true"
        class="mb-3"
        :error="errors['excuse_statut']"
        :options="[
          { designation: 'Amendée', id: -2 },
          { designation: 'Refusée', id: -1 },
          { designation: 'A traiter', id: 0 },
          { designation: 'Validée', id: 1 },
        ]"
        label="Statut"
      />
      <base-input
        v-if="hasValidationPermission"
        v-model="form.justification"
        :error="errors['justification']"
        class="mb-3"
      >
        <template #label> Justification de la décision <em>(optionnel)</em> </template>
      </base-input>
    </div>
    <div class="modal-footer">
      <button type="submit" class="btn btn-outline-primary">Valider</button>
      <button type="button" class="btn btn-outline-secondary" @click="close">Annuler</button>
    </div>
  </form>
</template>
