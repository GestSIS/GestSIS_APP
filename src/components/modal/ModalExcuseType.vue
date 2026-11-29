<script setup>
import { reactive } from "vue";
import { useExcuseTypeStore } from "../../stores/exercice/ExcuseType.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  statut: 1,
  amende: false,
  ...data,
});

const excuseTypeStore = useExcuseTypeStore();
const { closeModal } = useModalStore();

const save = async () => {
  const action =
    (form.id || 0) === 0 ? excuseTypeStore.addExcuseType : excuseTypeStore.updateExcuseType;
  const { ok } = await submit(() => action(form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} une excuse type</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input v-model="form.tri" label="Tri" required :error="errors['tri']" class="mb-3" />
      <base-input
        v-model="form.abreviation"
        label="Abréviation"
        required
        :error="errors['abreviation']"
        class="mb-3"
      />
      <base-input
        v-model="form.designation"
        label="Désignation"
        required
        :error="errors['designation']"
        class="mb-3"
      />
      <base-checkbox class="mb-3" v-model="form.amende" label="Amende" />
      <base-select
        v-model="form.statut"
        :required="true"
        class="mb-3"
        :error="errors['compte_id']"
        label="Disponibilité"
        :options="[
          { id: 0, designation: 'Désactivé' },
          { id: 1, designation: 'Exercice + S\'excuser' },
          { id: 2, designation: 'Exercice' },
        ]"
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
