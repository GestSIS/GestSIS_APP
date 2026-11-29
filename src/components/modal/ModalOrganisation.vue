<script setup>
import { reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useAdminStore } from "../../stores/admin/Admin.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { callback, data } = defineProps({
  data: {
    type: Object,
    default: () => ({}),
  },
  callback: {
    type: Function,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  nom: "",
  abreviation: "",
  mobile: false,
  org_key: "",
  ...data,
});

const adminStore = useAdminStore();
const { closeModal } = useModalStore();

const close = () => {
  (callback(null) ?? Promise.resolve()).then((close) => {
    if (close ?? true) {
      closeModal();
    }
  });
};

const save = async () => {
  const action = form?.id ? adminStore.editOrganisation : adminStore.addOrganisation;
  const { ok } = await submit(
    () => action(form).then(callback),
    "Erreur lors de l'ajout de l'organisation",
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} une organisation</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="close"></button>
    </div>
    <div class="modal-body">
      <base-input v-model="form.nom" label="Nom" required :error="errors['nom']" class="mb-3" />
      <base-input
        v-model="form.abreviation"
        label="Abréviation"
        required
        :error="errors['abreviation']"
        class="mb-3"
      />
      <base-input
        v-model="form.org_key"
        label="ORG KEY"
        required
        :readonly="form?.id"
        :disabled="form?.id"
        :error="errors['org_key']"
        class="mb-3"
      />
      <base-checkbox v-model="form.mobile" label="Mobile" class="mb-3" />
    </div>
    <div class="modal-footer">
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
      <button type="button" class="btn btn-outline-secondary" @click="close">Annuler</button>
    </div>
  </form>
</template>
