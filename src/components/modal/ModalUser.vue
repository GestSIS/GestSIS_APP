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
const awn = useNotification();
const adminStore = useAdminStore();

const save = async () => {
  if (!form?.id) {
    return awn.alert("Impossible d'ajouter un utilisateur pour le moment");
  }
  const { ok } = await submit(() => adminStore.editUser(form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} Utilisateur</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="m-user-name">Nom</label>
        <input
          id="m-user-name"
          v-model="form.name"
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['name'] }"
          name="name"
          required
          min="1"
        />
      </div>
      <div class="mb-5">
        <label for="m-user-email">Email</label>
        <input
          id="m-user-email"
          v-model="form.email"
          type="email"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['email'] }"
          name="m-user-email"
          required
        />
      </div>
      <div class="mb-5">
        <input
          id="user-admin"
          v-model="form.admin"
          name="user-admin"
          type="checkbox"
          class="check"
        />
        <label for="user-admin" class="ms-1">Admin</label>
      </div>
      <div class="mb-5">
        <label for="m-user-pending-deactivation">pending_deactivation_at</label>
        <input
          id="m-user-pending-deactivation"
          :value="formatDate(form.pending_deactivation_at)"
          type="text"
          readonly
          disabled
          class="form-control form-control-sm"
          name="pending_deactivation_at"
        />
      </div>
      <div class="mb-5">
        <label for="m-user-disabled-at">disabled_at</label>
        <input
          id="m-user-disabled-at"
          :value="formatDate(form.disabled_at)"
          type="text"
          readonly
          disabled
          class="form-control form-control-sm"
          name="disabled_at"
        />
      </div>
    </div>
    <div class="dialog-footer">
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
      <button type="button" class="btn-outline theme-secondary" @click="closeModal">Annuler</button>
    </div>
  </form>
</template>
