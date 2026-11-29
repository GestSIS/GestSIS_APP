<script setup>
import { reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useAdminStore } from "../../stores/admin/Admin.js";
import { useSubmit } from "../../composables/useSubmit.js";

const adminStore = useAdminStore();

const { callback, data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
  callback: {
    type: Function,
    default: () => {},
  },
});

const { closeModal } = useModalStore();
const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  reason: "",
  until: "",
});

const save = async () => {
  const { ok, data: updatedUser } = await submit(
    () =>
      adminStore.grantTwoFactorExemption(
        data.user_id,
        form.reason,
        // `<input type="date">` donne "YYYY-MM-DD", que `new Date()` lirait comme
        // minuit UTC : l'exemption doit couvrir toute la journée choisie, en heure locale.
        form.until ? new Date(`${form.until}T23:59:59`).toISOString() : null,
      ),
    "Erreur lors de l'octroi de l'exemption",
  );
  if (ok) {
    closeModal();
    callback(updatedUser);
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">Exempter du 2FA</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <p class="text-body-secondary small">
        L'utilisateur ne sera pas bloqué au login sans 2FA tant que l'exemption s'applique.
      </p>
      <base-input
        v-model="form.reason"
        label="Raison"
        required
        :error="errors['reason']?.[0]"
        class="mb-3"
      />
      <base-input
        v-model="form.until"
        label="Jusqu'au (optionnel)"
        type="date"
        :error="errors['until']?.[0]"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Annuler</button>
      <button :disabled="isSubmitting || !form.reason" type="submit" class="btn btn-primary">
        Exempter
      </button>
    </div>
  </form>
</template>
