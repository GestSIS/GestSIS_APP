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
const awn = useNotification();

// `totpActive` : la création exige le mot de passe, et aussi un code TOTP si
// c'est une méthode active du compte (même ré-authentification que pour les
// autres actions 2FA sensibles).
const { totpActive = false, ...initialForm } = data ?? {};

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  expires_in_days: 30,
  permission_ids: [],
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
    awn.alert("Veuillez sélectionner au moins un SIS");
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
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} un jeton d'API</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div v-if="token" class="dialog-body">
      <div class="alert theme-info">
        <div class="flex-grow-1">
          <p>
            Voici votre jeton d'API, il ne vous sera plus jamais affiché. Veuillez le copier et le
            conserver précieusement.
          </p>
        </div>
      </div>

      <label for="copy-to-clipboard" class="form-label">Access Token</label>
      <div class="input-group">
        <input
          type="text"
          class="form-control"
          placeholder=""
          :value="token"
          readonly
          aria-label="Copier dans le press-papier"
          aria-describedby="copy-to-clipboard"
        />
        <button
          aria-label="Copier le jeton"
          id="copy-to-clipboard"
          class="btn-outline theme-secondary"
          type="button"
          @click="copyToClipboard(token)"
        >
          <font-awesome-icon :icon="['far', 'clipboard']" />
        </button>
      </div>
    </div>
    <div v-if="!token" class="dialog-body">
      <div class="mb-5">
        <label for="nom">Nom</label>
        <input
          id="nom"
          v-model="form.name"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['name'] }"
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
        <label for="description">Validité</label>
        <div class="input-group">
          <input
            id="expires_in_days"
            v-model="form.expires_in_days"
            type="number"
            min="1"
            required
            class="form-control form-control-sm"
            :class="{ 'is-invalid': errors['expires_in_days'] }"
          />
          <span class="input-group-text">jours</span>
        </div>
      </div>
      <div v-if="!hasSingleSis" class="mb-5">
        <label for="designation">Sis</label>
        <div v-for="sis in sisListe" :key="sis.id" class="form-field">
          <input
            :id="'s' + sis.id"
            v-model="form.organisation_ids"
            type="checkbox"
            class="check"
            :value="sis.id"
          />
          <label :for="'s' + sis.id">{{ sis.nom }}</label>
        </div>
        <div class="invalid-feedback" :class="{ 'd-block': errors['organisation_ids'] }">
          {{ errors["organisation_ids"] }}
        </div>
      </div>
      <div class="mb-5">
        <label for="designation">Permissions</label>
        <div v-for="permission in permissions" :key="permission.id" class="form-field">
          <input
            :id="'r' + permission.id"
            v-model="form.permission_ids"
            type="checkbox"
            class="check"
            :value="permission.id"
          />
          <label :for="'r' + permission.id">{{ permission.nom }}</label>
        </div>
        <div class="invalid-feedback" :class="{ 'd-block': errors['permission_ids'] }">
          {{ errors["permission_ids"] }}
        </div>
      </div>
      <p class="fg-secondary small mb-3">
        Confirmez votre identité pour créer ce jeton : il donne un accès durable à votre compte.
      </p>
      <div class="mb-5">
        <label for="api-token-password">Mot de passe</label>
        <input
          id="api-token-password"
          v-model="form.password"
          type="password"
          autocomplete="off"
          required
          class="form-control form-control-sm"
        />
      </div>
      <div v-if="totpActive" class="mb-5">
        <label for="api-token-code">Code de votre application d'authentification</label>
        <input
          id="api-token-code"
          v-model="form.code"
          type="text"
          autocomplete="one-time-code"
          autocapitalize="off"
          placeholder="123456"
          required
          class="form-control form-control-sm"
        />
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
