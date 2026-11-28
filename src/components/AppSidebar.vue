<script setup>
import { computed } from "vue";
import SisSelection from "/src/components/sis/SisSelection.vue";
import links from "/src/router/menu.js";
import { useAuthStore } from "../stores/auth/Auth.js";

const authStore = useAuthStore();

const isAdmin = computed(() => authStore.admin);
const isSapeur = computed(() => authStore.sapeurId);
const perms = computed(() => authStore.organisation.permissions);

const filteredLinks = computed(() =>
  links.filter(
    (l) =>
      (!l.permission && !l.permissions && !l.sapeur) ||
      perms.value?.includes(l.permission) ||
      perms.value?.filter((p) => new Set(l.permissions).has(p)).length ||
      (isAdmin.value && !l.sapeur) ||
      (l.sapeur && isSapeur.value),
  ),
);

defineEmits(["close"]);
</script>

<template>
  <aside id="sidebar" class="bg-chrome fg-white p-5">
    <router-link
      :to="{ name: 'accueil' }"
      class="sidebar-header ps-5 pe-5 d-block fg-white text-decoration-none"
    >
      <img alt="logo" src="../assets/logo.svg" class="logo text-center" />
      <h2 class="brand-text m-0 text-center">GestSIS</h2>
    </router-link>
    <sis-selection />
    <hr />

    <nav class="menu-options mt-3 nav flex-column" aria-label="Menu principal">
      <router-link
        v-for="link in filteredLinks"
        :key="link.nom"
        :to="link.to"
        class="nav-link text-start"
        active-class="active"
        :class="{
          active: (link?.active ?? (() => false))($route),
        }"
        @click="$emit('close')"
      >
        <font-awesome-icon :icon="link.icon" class="sidebar-icon" />
        <span class="ms-5">{{ link.nom }}</span>
      </router-link>
    </nav>
  </aside>
</template>

<style scoped>
.sidebar-icon {
  width: 20px;
}

.logo {
  max-width: 80px;
  display: block;
  margin: 0px auto -15px auto;
}

aside {
  overflow: scroll;
  border-right: 1px solid var(--border-color-translucent);
}

/* Menu vertical façon nav-pills de Bootstrap 5 (en v6, .nav-pills est un contrôle
   segmenté) : liens pleine largeur (étirés par la colonne flex) alignés à gauche,
   actif sur fond primaire, survol sur fond blanc. Les couleurs passent par les tokens de .nav-link et non par une
   classe utilitaire (fg-white), qui écraserait la couleur de survol. */
.menu-options {
  --nav-gap: 0;
  --nav-link-gap: 0;
  --nav-link-justify: flex-start;
  --nav-link-padding-x: 1rem;
  --nav-link-padding-y: 0.5rem;
  --nav-link-border-width: 0;
  --nav-link-color: var(--white);
  --nav-link-hover-color: var(--primary-base);
  --nav-link-hover-bg: var(--white);
  --nav-link-active-color: var(--white);
  --nav-link-active-bg: var(--primary-base);
}

.menu-options .nav-link {
  border-radius: var(--radius-4);
}

/* Mobile/tablette : sidebar en offcanvas par-dessus le contenu */
@media (max-width: 991.98px) {
  aside#sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    width: 260px;
    max-width: 85vw;
    z-index: 1045;
    transform: translateX(-100%);
    transition: transform 0.3s ease-in-out;
    box-shadow: 0 0 15px rgba(0, 0, 0, 0.4);
  }

  aside#sidebar.show {
    transform: translateX(0);
  }
}

/* Desktop : le bouton "hamburger" replie/déplie la sidebar dans le flux */
@media (min-width: 992px) {
  aside#sidebar:not(.show) {
    display: none;
  }
}
</style>
