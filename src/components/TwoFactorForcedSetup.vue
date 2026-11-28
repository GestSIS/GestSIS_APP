<script setup>
import { ref } from "vue";
import QRCode from "qrcode";
import { useAuthStore } from "../stores/auth/Auth";

// Étape de configuration 2FA obligatoire, partagée entre PageLogin (parcours
// forcé au login pour un compte déjà existant) et PageRegister (2FA requis
// dès la confirmation d'email pour un compte fraîchement créé) : dans les
// deux cas, `authStore.twoFactorSetupToken` est déjà posé par l'appelant
// avant le montage de ce composant. Offre le même choix TOTP/WebAuthn que le
// parcours volontaire (voir ModalChooseTwoFactorMethod), au lieu d'imposer
// TOTP par défaut.
const emit = defineEmits(["done", "cancel"]);

const authStore = useAuthStore();

// 'choose' -> 'totp-qr' | 'webauthn' -> 'recovery-codes'
const step = ref("choose");
const code = ref("");
const codeError = ref(null);
const provisioningUri = ref("");
const qrCodeDataUrl = ref("");
const secret = ref("");
const recoveryCodes = ref([]);

const webauthnName = ref("");
const webauthnError = ref(null);
const webauthnLoading = ref(false);

const chooseTotp = async () => {
  webauthnError.value = null;
  step.value = "totp-qr";
  try {
    const data = await authStore.enableTwoFactor();
    provisioningUri.value = data.provisioningUri;
    secret.value = data.secret;
    qrCodeDataUrl.value = await QRCode.toDataURL(data.provisioningUri);
  } catch (err) {
    // Même retour que l'échec WebAuthn : message affiché sur l'écran de choix
    webauthnError.value = err?.message || "Échec de l'activation de la double authentification";
    step.value = "choose";
  }
};

const chooseWebauthn = () => {
  webauthnError.value = null;
  step.value = "webauthn";
};

const confirmTotp = async () => {
  codeError.value = null;
  try {
    const data = await authStore.confirmTwoFactor(code.value);
    recoveryCodes.value = data.recoveryCodes || [];
    step.value = "recovery-codes";
  } catch (err) {
    codeError.value = err?.message || "Code invalide";
  }
};

const registerWebauthn = async () => {
  webauthnError.value = null;
  webauthnLoading.value = true;
  try {
    const data = await authStore.registerWebauthnCredential(webauthnName.value);
    recoveryCodes.value = data.recoveryCodes || [];
    step.value = "recovery-codes";
  } catch (err) {
    // Échec (annulation, refus, timeout, erreur serveur) : retour au choix de
    // la méthode plutôt que de rester bloqué sur le formulaire WebAuthn, avec
    // le message affiché sur cet écran de choix.
    webauthnError.value = err?.message || "Échec de l'ajout de la clé";
    step.value = "choose";
  } finally {
    webauthnLoading.value = false;
  }
};

const cancel = () => {
  authStore.cancelTwoFactorChallenge();
  emit("cancel");
};
</script>

<template>
  <div class="text-center form-signin">
    <template v-if="step === 'choose'">
      <h1 class="h3 mb-5">Configuration du 2FA obligatoire</h1>
      <p class="fg-secondary">
        Le 2FA est désormais obligatoire sur votre compte. Choisissez comment confirmer votre
        identité à la connexion, en plus de votre mot de passe.
      </p>
      <div v-if="webauthnError" class="alert theme-danger">
        <div class="flex-grow-1">
          {{ webauthnError }}
        </div>
      </div>
      <button
        type="button"
        class="btn-outline theme-primary w-100 mb-3 text-start"
        @click="chooseTotp"
      >
        <strong>Application d'authentification</strong>
        <div class="small fg-secondary">
          Google Authenticator, Authy, … — un code à 6 chiffres généré sur votre téléphone.
        </div>
      </button>
      <button
        type="button"
        class="btn-outline theme-primary w-100 mb-3 text-start"
        @click="chooseWebauthn"
      >
        <strong>Clé de sécurité ou biométrie</strong>
        <div class="small fg-secondary">
          Clé USB, Touch ID, Windows Hello, ou une passkey de votre téléphone.
        </div>
      </button>
      <button type="button" class="btn-link" @click="cancel">Retour</button>
    </template>

    <template v-else-if="step === 'totp-qr'">
      <h1 class="h3 mb-5">Application d'authentification</h1>
      <p class="fg-secondary">
        Scannez ce QR code avec votre application d'authentification (Google Authenticator, Authy,
        …), puis entrez le code généré pour terminer.
      </p>
      <img :src="qrCodeDataUrl" alt="QR code 2FA" class="img-fluid mb-3" />
      <p class="fg-secondary small mb-5">
        Impossible de scanner ? Entrez ce code manuellement : <code>{{ secret }}</code>
      </p>
      <form @submit.prevent="confirmTotp">
        <label for="two-factor-setup-code" class="visually-hidden">Code</label>
        <input
          id="two-factor-setup-code"
          v-model="code"
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          class="form-control form-control-sm mb-3"
          placeholder="Code à 6 chiffres"
          required
          autofocus
          :class="{ 'is-invalid': codeError }"
        />
        <div v-if="codeError" class="invalid-feedback d-block mb-3">{{ codeError }}</div>
        <button class="btn-lg btn-solid theme-primary w-100 mb-3" type="submit">
          Activer et continuer
        </button>
      </form>
      <button type="button" class="btn-link" @click="step = 'choose'">Autre méthode</button>
      <button type="button" class="btn-link" @click="cancel">Retour</button>
    </template>

    <template v-else-if="step === 'webauthn'">
      <h1 class="h3 mb-5">Clé de sécurité</h1>
      <p class="fg-secondary">
        Donnez un nom à cette clé, puis suivez les instructions de votre navigateur (clé USB, Touch
        ID, Windows Hello, …).
      </p>
      <form @submit.prevent="registerWebauthn">
        <label for="two-factor-setup-webauthn-name" class="visually-hidden">Nom de la clé</label>
        <input
          id="two-factor-setup-webauthn-name"
          v-model="webauthnName"
          type="text"
          class="form-control form-control-sm mb-3"
          placeholder="ex. YubiKey bleue"
          required
          autofocus
        />
        <button
          class="btn-lg btn-solid theme-primary w-100 mb-3"
          type="submit"
          :disabled="webauthnLoading"
        >
          {{ webauthnLoading ? "En attente du navigateur…" : "Activer et continuer" }}
        </button>
      </form>
      <button type="button" class="btn-link" @click="step = 'choose'">Autre méthode</button>
      <button type="button" class="btn-link" @click="cancel">Retour</button>
    </template>

    <template v-else-if="step === 'recovery-codes'">
      <h1 class="h3 mb-5">Codes de secours</h1>
      <p class="fg-secondary">
        Notez ces codes dans un endroit sûr. Chacun ne peut être utilisé qu'une seule fois pour vous
        connecter si vous perdez l'accès à votre méthode de double authentification.
      </p>
      <ul class="list-unstyled font-monospace mb-5">
        <li v-for="recoveryCode in recoveryCodes" :key="recoveryCode">{{ recoveryCode }}</li>
      </ul>
      <button class="btn-lg btn-solid theme-primary w-100" type="button" @click="emit('done')">
        J'ai noté mes codes, continuer
      </button>
    </template>
  </div>
</template>
