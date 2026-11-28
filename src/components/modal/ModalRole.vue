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
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} un rôle</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="nom">Nom</label>
        <input
          id="nom"
          v-model="form.nom"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['nom'] }"
        />
      </div>
      <div class="mb-5">
        <label for="description">Description</label>
        <input
          id="description"
          v-model="form.description"
          type="text"
          required
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['description'] }"
        />
      </div>
      <div class="mb-5">
        <label for="designation">Permissions</label>
        <div v-for="permission in permissions" :key="permission.id" class="form-field">
          <input
            :id="'r' + permission.id"
            v-model="form.permissions"
            type="checkbox"
            class="check"
            :value="permission.id"
          />
          <label :for="'r' + permission.id">{{ permission.nom }}</label>
        </div>
        <div class="invalid-feedback" :class="{ 'd-block': errors['permissions'] }">
          {{ errors["permissions"] }}
        </div>
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
