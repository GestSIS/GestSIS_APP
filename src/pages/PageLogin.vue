<script setup>
import { ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth/Auth";
import TwoFactorForcedSetup from "../components/TwoFactorForcedSetup.vue";

const email = ref(null);
const password = ref(null);
const rememberMe = ref(true);
const errors = ref(null);
const submitting = ref(false);

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();

// 'credentials' -> 'challenge' (2FA déjà activé) ou 'setup-qr' -> 'setup-recovery-codes'
// (2FA obligatoire, pas encore configuré).
const step = ref("credentials");
const code = ref("");
const codeError = ref(null);

// null tant que l'utilisateur n'a pas choisi (affiche le sélecteur), sinon
// 'totp' | 'webauthn'. Fixé directement si une seule méthode est disponible.
const twoFactorMethod = ref(null);
const webauthnError = ref(null);
const webauthnLoading = ref(false);
// Incrémenté à chaque tentative et par « Retour » : une tentative dépassée n'a plus
// le droit de naviguer ni d'afficher une erreur.
let webauthnAttempt = 0;

const goToDestination = () => router.push(route.query.redirect ? route.query.redirect : "accueil");

const login = async () => {
  // Chaque requête est comptée par le throttling d'Auth, et deux réponses
  // lanceraient deux vérifications WebAuthn en parallèle.
  if (submitting.value) {
    return;
  }
  if (
    email.value?.trim()?.toLowerCase()?.endsWith("@gestsis.ch") &&
    email.value?.trim()?.toLowerCase() !== "admin@gestsis.ch" &&
    email.value?.trim()?.toLowerCase() !== "demo@gestsis.ch"
  ) {
    errors.value = {
      email: "Email invalid",
    };
    return;
  }

  submitting.value = true;
  authStore
    .login({
      email: email.value?.trim(),
      password: password.value,
      rememberMe: rememberMe.value,
    })
    .then((result) => {
      errors.value = null;
      if (result?.requiresTwoFactor) {
        step.value = "challenge";
        const methods = authStore.twoFactorAvailableMethods;
        if (methods.length === 1 && methods[0] === "webauthn") {
          useWebauthnLogin();
        } else {
          twoFactorMethod.value = methods.length === 1 ? methods[0] : null;
        }
        return;
      }
      if (result?.requiresTwoFactorSetup) {
        step.value = "setup";
        return;
      }
      goToDestination();
    })
    .catch((err) => {
      if (err?.requiresEmailConfirmation) {
        router.push({
          name: "register",
          query: { confirm: email.value?.trim(), redirect: route.query.redirect },
        });
        return;
      }
      errors.value = err;
    })
    .finally(() => {
      submitting.value = false;
    });
};

const verifyChallenge = async () => {
  codeError.value = null;
  try {
    await authStore.verifyTwoFactor(code.value);
    goToDestination();
  } catch (err) {
    codeError.value = err?.message || "Code invalide";
  }
};

const useWebauthnLogin = async () => {
  const attempt = ++webauthnAttempt;
  twoFactorMethod.value = "webauthn";
  webauthnError.value = null;
  webauthnLoading.value = true;
  try {
    await authStore.verifyWebauthnLogin();
    if (attempt === webauthnAttempt) {
      goToDestination();
    }
  } catch (err) {
    if (attempt === webauthnAttempt) {
      webauthnError.value = err?.message || "Échec de la vérification WebAuthn";
    }
  } finally {
    if (attempt === webauthnAttempt) {
      webauthnLoading.value = false;
    }
  }
};

const backToCredentials = () => {
  webauthnAttempt++;
  webauthnLoading.value = false;
  authStore.cancelTwoFactorChallenge();
  step.value = "credentials";
  code.value = "";
  codeError.value = null;
  twoFactorMethod.value = null;
  webauthnError.value = null;
};
</script>

<template>
  <div class="centered">
    <form v-if="step === 'credentials'" class="text-center form-signin" @submit.prevent="login">
      <h1 class="h3 mb-5">Veuillez-vous connecter</h1>
      <label for="inputEmail" class="visually-hidden">Email</label>
      <input
        id="inputEmail"
        v-model="email"
        type="email"
        class="form-control form-control-sm"
        placeholder="Email"
        required
        autofocus
        autocomplete="username"
        :class="{ 'is-invalid': errors }"
      />
      <label for="inputPassword" class="visually-hidden">Mot de passe</label>
      <input
        id="inputPassword"
        v-model="password"
        type="password"
        class="form-control form-control-sm"
        placeholder="Mot de passe"
        required
        autocomplete="current-password"
        :class="{ 'is-invalid': errors }"
      />
      <div v-if="errors" class="invalid-feedback">Informations de connexion invalides</div>
      <div class="text-start mb-5 mt-3">
        <base-checkbox v-model="rememberMe" label="Se souvenir de moi sur cet appareil" />
      </div>
      <button class="btn-lg btn-solid theme-primary w-100" type="submit" :disabled="submitting">
        Se connecter
      </button>
      <p class="mt-12 mb-5 fg-secondary">© GestSIS {{ new Date().getFullYear() }}</p>

      <router-link :to="{ name: 'forgotten-password' }" class="btn-link"
        >Mot de passe oublié</router-link
      >
      <router-link :to="{ name: 'register' }" class="btn-link">S'enregistrer</router-link>
    </form>

    <div v-else-if="step === 'challenge'" class="text-center form-signin">
      <h1 class="h3 mb-5">Double authentification</h1>

      <template v-if="twoFactorMethod === null">
        <p class="fg-secondary">Choisissez une méthode de vérification.</p>
        <button
          v-if="authStore.twoFactorAvailableMethods.includes('totp')"
          type="button"
          class="btn-outline theme-primary w-100 mb-3"
          @click="twoFactorMethod = 'totp'"
        >
          Code d'authentification
        </button>
        <button
          v-if="authStore.twoFactorAvailableMethods.includes('webauthn')"
          type="button"
          class="btn-outline theme-primary w-100 mb-3"
          @click="useWebauthnLogin"
        >
          Clé de sécurité / biométrie
        </button>
        <button type="button" class="btn-link" @click="backToCredentials">Retour</button>
      </template>

      <form v-else-if="twoFactorMethod === 'totp'" @submit.prevent="verifyChallenge">
        <p class="fg-secondary">
          Entrez le code généré par votre application d'authentification, ou un de vos codes de
          secours.
        </p>
        <label for="totp-code" class="visually-hidden">Code</label>
        <input
          id="totp-code"
          v-model="code"
          type="text"
          autocomplete="one-time-code"
          autocapitalize="off"
          class="form-control form-control-sm mb-3"
          placeholder="Code à 6 chiffres"
          required
          autofocus
          :class="{ 'is-invalid': codeError }"
        />
        <div v-if="codeError" class="invalid-feedback d-block mb-3">{{ codeError }}</div>
        <button class="btn-lg btn-solid theme-primary w-100 mb-3" type="submit">Valider</button>
        <button
          v-if="authStore.twoFactorAvailableMethods.length > 1"
          type="button"
          class="btn-link"
          @click="twoFactorMethod = null"
        >
          Autre méthode
        </button>
        <button type="button" class="btn-link" @click="backToCredentials">Retour</button>
      </form>

      <template v-else-if="twoFactorMethod === 'webauthn'">
        <p v-if="webauthnLoading" class="fg-secondary">
          Suivez les instructions de votre navigateur…
        </p>
        <div v-if="webauthnError" class="alert theme-danger">
          <div class="flex-grow-1">
            {{ webauthnError }}
          </div>
        </div>
        <button
          type="button"
          class="btn-lg btn-solid theme-primary w-100 mb-3"
          :disabled="webauthnLoading"
          @click="useWebauthnLogin"
        >
          Réessayer
        </button>
        <button
          v-if="authStore.twoFactorAvailableMethods.length > 1"
          type="button"
          class="btn-link"
          @click="twoFactorMethod = null"
        >
          Autre méthode
        </button>
        <button type="button" class="btn-link" @click="twoFactorMethod = 'recovery'">
          Je n'ai plus accès à ma clé de sécurité
        </button>
        <button type="button" class="btn-link" @click="backToCredentials">Retour</button>
      </template>

      <form v-else-if="twoFactorMethod === 'recovery'" @submit.prevent="verifyChallenge">
        <p class="fg-secondary">Entrez un de vos codes de secours.</p>
        <label for="recovery-code" class="visually-hidden">Code de secours</label>
        <input
          id="recovery-code"
          v-model="code"
          type="text"
          autocomplete="one-time-code"
          autocapitalize="off"
          class="form-control form-control-sm mb-3"
          placeholder="xxxx-xxxx"
          required
          autofocus
          :class="{ 'is-invalid': codeError }"
        />
        <div v-if="codeError" class="invalid-feedback d-block mb-3">{{ codeError }}</div>
        <button class="btn-lg btn-solid theme-primary w-100 mb-3" type="submit">Valider</button>
        <button type="button" class="btn-link" @click="twoFactorMethod = 'webauthn'">
          Utiliser ma clé de sécurité
        </button>
        <button type="button" class="btn-link" @click="backToCredentials">Retour</button>
      </form>
    </div>

    <TwoFactorForcedSetup
      v-else-if="step === 'setup'"
      @done="goToDestination"
      @cancel="backToCredentials"
    />
  </div>
</template>

<style scoped>
.centered {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--bg-2);
}

.form-signin {
  width: 100%;
  max-width: 330px;
  padding: 15px;
  margin: 0 auto;
}

.form-signin .form-control {
  position: relative;
  box-sizing: border-box;
  height: auto;
  padding: 10px;
  font-size: 16px;
}
</style>
