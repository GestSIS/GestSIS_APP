<script setup>
import { reactive } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useAdminStore } from "../../stores/admin/Admin.js";
import { useSubmit } from "../../composables/useSubmit.js";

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

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  name: "",
  email: "",
  admin: false,
  ...data,
});

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("fr-CH").slice(0, 10) : "";

const { closeModal } = useModalStore();
const notify = useNotification();
const adminStore = useAdminStore();

const save = async () => {
  if (!form?.id) {
    return notify.alert("Impossible d'ajouter un utilisateur pour le moment");
  }
  const { ok, data: user } = await submit(() => adminStore.editUser(form));
  if (ok) {
    callback(user);
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} Utilisateur</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="form.name"
        label="Nom"
        required
        min="1"
        :error="errors['name']"
        class="mb-3"
      />
      <base-input
        v-model="form.email"
        label="Email"
        type="email"
        required
        :error="errors['email']"
        class="mb-3"
      />
      <base-checkbox v-model="form.admin" label="Admin" class="mb-3" />
      <base-input
        label="pending_deactivation_at"
        :model-value="formatDate(form.pending_deactivation_at)"
        readonly
        disabled
        class="mb-3"
      />
      <base-input
        label="disabled_at"
        :model-value="formatDate(form.disabled_at)"
        readonly
        disabled
        class="mb-3"
      />
    </div>
    <div class="modal-footer">
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
      <button type="button" class="btn btn-outline-secondary" @click="closeModal">Annuler</button>
    </div>
  </form>
</template>
