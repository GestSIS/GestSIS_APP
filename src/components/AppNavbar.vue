<script setup>
import { computed, ref, useTemplateRef } from "vue";
import * as releases from "../../releases.json";
import { DOC_URL } from "../http/Env.js";
import { useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth/Auth.js";
import { useTheme } from "../composables/useTheme.js";
import { safeLocalStorage } from "../tools/storage.js";

const router = useRouter();
const authStore = useAuthStore();
const { theme, toggleTheme } = useTheme();

const { hideSidebar, noSidebar } = defineProps({
  hideSidebar: {
    type: Boolean,
    default: false,
  },
  noSidebar: {
    type: Boolean,
    default: false,
  },
});
defineEmits(["toggleSidebar"]);
const showNotif = ref(
  safeLocalStorage.get("latestReleaseDate") != releases.releases[0].date ||
    safeLocalStorage.get("latestSeenVersion") != releases.releases[0].version,
);

const isAdmin = computed(() => authStore.admin);
const dropdownComponent = useTemplateRef("dropdown");

const clickInfo = (navigate) => {
  showNotif.value = false;
  navigate();
};
const parametres = () => {
  dropdownComponent.value.close();
  router.push({ name: "utilisateur" });
};
const logout = async () => {
  await authStore.logout();
};
// stopImpersonation() ramène elle-même sur la liste des utilisateurs.
const quitterImpersonation = async () => {
  await authStore.stopImpersonation();
};
</script>

<template>
  <div v-if="authStore.impersonating" class="bg-warning fg-black text-center py-1 print:d-none">
    Vous êtes connecté en tant que <strong>{{ authStore.user?.name }}</strong> (usurpation)
    <button type="button" class="btn-sm btn-solid theme-inverse ms-3" @click="quitterImpersonation">
      Quitter
    </button>
  </div>
  <nav
    aria-label="Barre supérieure"
    class="navbar navbar-expand border-bottom px-5 print:d-none"
    :class="theme === 'dark' ? 'bg-chrome' : 'bg-2'"
  >
    <ul class="navbar-nav align-items-center">
      <li v-if="!noSidebar" class="nav-item">
        <button
          type="button"
          aria-label="Afficher ou masquer le menu"
          class="btn-sm btn-icon btn-outline theme-secondary"
          @click="$emit('toggleSidebar')"
        >
          <font-awesome-icon :icon="['fas', 'bars']" />
        </button>
      </li>
      <li v-if="isAdmin" class="nav-item">
        <router-link v-slot="{ navigate }" :to="{ name: 'admin-organisations' }" custom>
          <button type="button" class="nav-link" @click="clickInfo(navigate)">Admin</button>
        </router-link>
      </li>
    </ul>
    <ul class="navbar-nav align-items-center ms-auto">
      <li class="nav-item">
        <button
          type="button"
          class="nav-link"
          :title="theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'"
          @click="toggleTheme"
        >
          <font-awesome-icon :icon="['fas', theme === 'dark' ? 'sun' : 'moon']" />
        </button>
      </li>
      <li class="nav-item">
        <a
          aria-label="GestSIS sur GitHub (nouvel onglet)"
          href="https://github.com/GestSIS"
          target="_blank"
          rel="noopener noreferrer"
          class="nav-link"
        >
          <font-awesome-icon :icon="['brands', 'github']" />
        </a>
      </li>
      <li class="nav-item">
        <a
          aria-label="Documentation (nouvel onglet)"
          :href="DOC_URL"
          target="_blank"
          class="nav-link"
        >
          <font-awesome-icon :icon="['far', 'question-circle']" />
        </a>
      </li>
      <router-link v-slot="{ navigate }" :to="{ name: 'about' }" custom>
        <li class="nav-item">
          <button type="button" class="nav-link position-relative" @click="clickInfo(navigate)">
            <font-awesome-icon :icon="['fas', 'bell']" />
            <span
              v-if="showNotif"
              class="position-absolute top-0 start-100 translate-middle p-1 bg-danger rounded-circle"
            >
              <span class="visually-hidden">nouveautés disponibles</span>
            </span>
          </button>
        </li>
      </router-link>
      <base-dropdown
        ref="dropdown"
        tag="li"
        class="nav-item"
        button-class="nav-link"
        menu-class="menu-end"
      >
        <template #title>
          <font-awesome-icon :icon="['fas', 'user']" />
        </template>
        <template #default>
          <button class="menu-item" @click="parametres">Paramètres</button>
          <div class="menu-divider" />
          <button class="menu-item" @click="logout">Déconnexion</button>
        </template>
      </base-dropdown>
    </ul>
  </nav>
</template>

<style scoped>
/* Bootstrap 6 impose une hauteur minimale de 3.5rem et des nav-links de 38px :
   plus compact, comme en v5 (liens alignés sur le bouton btn-sm de 32px). */
.navbar {
  --navbar-min-height: auto;
  --navbar-padding-y: 0.375rem;
}
.navbar-nav {
  --nav-link-padding-y: 0.25rem;
}
</style>
