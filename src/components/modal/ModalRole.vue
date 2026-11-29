<script setup>
import { computed, reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useAuthStore } from "../../stores/auth/Auth.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const authStore = useAuthStore();

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  permissions: [],
  organisation_id: authStore.organisation.activeId,
  ...data,
});

const permissions = computed(() => authStore.permissions.slice().sort((a, b) => a.tri - b.tri));

const { closeModal } = useModalStore();

const save = async () => {
  const { ok } = await submit(() => authStore[form.id ? "updateRole" : "createRole"](form));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un rôle</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input v-model="form.nom" label="Nom" required :error="errors['nom']" class="mb-3" />
      <base-input
        v-model="form.description"
        label="Description"
        required
        :error="errors['description']"
        class="mb-3"
      />
      <fieldset class="mb-3">
        <legend class="fs-6 mb-0">Permissions</legend>
        <base-checkbox
          v-for="permission in permissions"
          :key="permission.id"
          v-model="form.permissions"
          :label="permission.nom"
          :value="permission.id"
        />
        <div class="invalid-feedback" :class="{ 'd-block': errors['permissions'] }">
          {{ errors["permissions"] }}
        </div>
      </fieldset>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
