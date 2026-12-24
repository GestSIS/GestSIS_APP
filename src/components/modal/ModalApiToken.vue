<script setup>
import { computed, reactive, ref } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useAuthStore } from "../../stores/auth/Auth.js";
import { useNotification } from "../../composables/useNotification.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useClipboard } from "../../composables/useClipboard.js";

const { copy } = useClipboard();

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const authStore = useAuthStore();
const notify = useNotification();

// `totpActive` : la création exige le mot de passe, et aussi un code TOTP si
// c'est une méthode active du compte (même ré-authentification que pour les
// autres actions 2FA sensibles).
const { totpActive = false, ...initialForm } = data ?? {};

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  expires_in_days: 30,
  permission_ids: [],
  sapeur_data_access: false,
  organisation_ids: [],
  password: "",
  code: "",
  ...initialForm,
});
const token = ref("");

const permissions = computed(() =>
  [...authStore.permissions]
    .sort((a, b) => a.tri - b.tri)
    .filter((p) => authStore.organisation.permissions.includes(p.api_key)),
);

// Uniquement les SIS de l'utilisateur (tous les SIS pour un admin)
const sisListe = computed(() => authStore.availableSisListe);
// Si l'utilisateur n'appartient qu'à un seul SIS, on masque la section
// et le jeton est assigné à ce SIS par défaut.
const hasSingleSis = computed(() => sisListe.value.length === 1);

if (!form.id && hasSingleSis.value && !form.organisation_ids.length) {
  form.organisation_ids = [sisListe.value[0].id];
}

const { closeModal } = useModalStore();

const save = async () => {
  if (token.value) {
    closeModal();
    return;
  }

  if (!form.organisation_ids?.length && !authStore.admin) {
    notify.alert("Veuillez sélectionner au moins un SIS");
    return;
  }
  const { ok, data } = await submit(
    () => authStore[form.id ? "updateApiToken" : "createApiToken"](form),
    "Erreur lors de la création du jeton",
  );
  if (ok) {
    token.value = data.token;
  }
};

const copyToClipboard = (text) => copy(text, "Jeton copié dans le presse-papiers");
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un jeton d'API</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div v-if="token" class="modal-body">
      <div class="alert alert-info">
        <p>
          Voici votre jeton d'API, il ne vous sera plus jamais affiché. Veuillez le copier et le
          conserver précieusement.
        </p>
      </div>

      <base-input :model-value="token" label="Access Token" readonly>
        <template #append>
          <button
            aria-label="Copier le jeton"
            class="btn btn-outline-secondary"
            type="button"
            @click="copyToClipboard(token)"
          >
            <font-awesome-icon :icon="['far', 'clipboard']" />
          </button>
        </template>
      </base-input>
    </div>
    <div v-if="!token" class="modal-body">
      <base-input v-model="form.name" label="Nom" required :error="errors['name']" class="mb-3" />
      <base-input
        v-model="form.description"
        label="Description"
        required
        :error="errors['description']"
        class="mb-3"
      />
      <base-input
        v-model="form.expires_in_days"
        label="Validité"
        type="number"
        min="1"
        required
        :error="errors['expires_in_days']"
        class="mb-3"
      >
        <template #append-text> jours </template>
      </base-input>
      <fieldset v-if="!hasSingleSis" class="mb-3">
        <legend class="fs-6 mb-0">Sis</legend>
        <base-checkbox
          v-for="sis in sisListe"
          :key="sis.id"
          v-model="form.organisation_ids"
          :label="sis.nom"
          :value="sis.id"
        />
        <div class="invalid-feedback" :class="{ 'd-block': errors['organisation_ids'] }">
          {{ errors["organisation_ids"] }}
        </div>
      </fieldset>
      <fieldset class="mb-3">
        <legend class="fs-6 mb-0">Données sapeur</legend>
        <base-checkbox v-model="form.sapeur_data_access" label="Accéder à mes données de sapeur" />
        <div class="form-text">
          Consulter vos informations personnelles (n° AVS, IBAN, adresse), exercices, interventions,
          matériel, décomptes, certificats de salaire et contrôles médicaux, et gérer vos absences
          et vos excuses.
        </div>
        <div class="invalid-feedback" :class="{ 'd-block': errors['sapeur_data_access'] }">
          {{ errors["sapeur_data_access"] }}
        </div>
      </fieldset>
      <fieldset class="mb-3">
        <legend class="fs-6 mb-0">Permissions</legend>
        <base-checkbox
          v-for="permission in permissions"
          :key="permission.id"
          v-model="form.permission_ids"
          :label="permission.nom"
          :value="permission.id"
        />
        <div class="invalid-feedback" :class="{ 'd-block': errors['permission_ids'] }">
          {{ errors["permission_ids"] }}
        </div>
      </fieldset>
      <p class="text-body-secondary small mb-2">
        Confirmez votre identité pour créer ce jeton : il donne un accès durable à votre compte.
      </p>
      <base-input
        v-model="form.password"
        label="Mot de passe"
        type="password"
        autocomplete="current-password"
        required
        class="mb-3"
      />
      <base-input
        v-if="totpActive"
        v-model="form.code"
        label="Code de votre application d'authentification"
        autocomplete="one-time-code"
        autocapitalize="off"
        placeholder="123456"
        required
        class="mb-3"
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
