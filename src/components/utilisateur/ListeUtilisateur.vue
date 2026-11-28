<script setup>
import { useModalStore } from "../../stores/common/Modal.js";
import { computed, ref } from "vue";
import { useAuthStore } from "../../stores/auth/Auth.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import permissions from "../../composables/permissions.js";
import { STATUT } from "../../tools/sapeur.js";

const sapeurStore = useSapeurStore();
const authStore = useAuthStore();

const loadPermissions = authStore.fetchPermissions();
const loadRoles = authStore.fetchRoles();
const loadUsers = authStore.fetchUsers();
const loadSapeurs = sapeurStore.fetchSapeurs();

const hasEditPermission = useHasPermission(permissions.UTILISATEUR.MODIFICATION);

const loading = ref(true);
Promise.all([loadUsers, loadPermissions, loadRoles, loadSapeurs]).then(
  () => (loading.value = false),
);

const filters = ref({
  inactif: false,
  special: true,
  user: "",
  sapeur: "",
});

const users = computed(() => authStore.users);
const roles = computed(() => authStore.roles);
const sapeurs = computed(() => sapeurStore.liste);

const computedData = computed(() =>
  users.value
    .map((u) => {
      const sapeurId = u.sapeur[0]?.sapeur_id;
      const sapeur = sapeurs.value.find((s) => s.id === sapeurId);
      // Pas de sapeur attendu (compte spécial) => actif par défaut.
      // Sapeur attendu mais introuvable (lien orphelin) => considéré inactif, comme un sapeur inactif.
      const actifStatut = !sapeurId
        ? true
        : sapeur?.statut_sapeur === STATUT.ACTIF || sapeur?.statut_civil === STATUT.ACTIF;
      return {
        ...u,
        special: !sapeurId,
        inactif: !u.user_roles?.length && !actifStatut,
        actifStatut,
        nom_prenom: !u?.sapeur?.length > 0 ? "-" : (sapeur?.nom_prenom ?? "-"),
        civil: !!sapeur && sapeur.statut_civil !== STATUT.JAMAIS,
      };
    })
    .filter((u) => (filters.value.inactif ? true : !u.inactif))
    .filter((u) => (filters.value.special ? true : !u.special))
    .filter((u) => {
      const sapeurId = u.sapeur[0]?.sapeur_id;
      const sapeur = sapeurs.value?.find((s) => s.id === sapeurId);
      return (
        sapeur?.nom_prenom
          ?.normalize("NFD")
          ?.replace(/[\u0300-\u036f]/g, "")
          ?.toLowerCase()
          ?.includes(
            filters.value.sapeur
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase(),
          ) ?? true
      );
    })
    .filter((u) =>
      u.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .includes(
          filters.value.user
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase(),
        ),
    ),
);

const { showModal } = useModalStore();
const formatRole = (id) => roles.value.find((r) => r.id === id)?.nom;

const edit = (user) =>
  showModal({
    component: "ModalUserRole",
    data: { ...user, roles: user.user_roles.map((r) => r.role_id) },
  });

const onRowClass = (dataItem) => {
  if (!dataItem) {
    return "";
  }
  return !dataItem?.actifStatut ? "theme-danger" : "";
};

const fields = [
  { title: "Utilisateur", key: "name" },
  { title: "Sapeur", slot: "sapeur" },
  { title: "Email", key: "email" },
  { title: "Rôles", key: "roles", slot: "badges" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <div class="col-12 md:col-12 xl:col-8">
    <base-card title="Filtres">
      <template #body>
        <form>
          <div class="row">
            <div class="md:col-3">
              <base-checkbox
                v-model="filters.special"
                class="mb-5"
                label="Afficher comptes spéciaux"
              />
            </div>
            <div class="md:col-3">
              <base-checkbox
                v-model="filters.inactif"
                class="mb-5"
                label="Afficher sapeurs inactifs"
              />
            </div>
            <div class="md:col-3">
              <input
                v-model="filters.user"
                type="text"
                placeholder="Utilisateur"
                class="form-control form-control-sm"
              />
            </div>
            <div class="md:col-3">
              <input
                v-model="filters.sapeur"
                type="text"
                placeholder="Sapeur"
                class="form-control form-control-sm"
              />
            </div>
          </div>
        </form>
      </template>
    </base-card>
  </div>
  <div class="md:col-12">
    <base-card title="Liste des utilisateurs">
      <template #body-table>
        <base-table
          :loading="loading"
          :fields="fields"
          no-data="Aucun utilisateur"
          :data="computedData"
          show-count
          :selectable="true"
          :row-class="onRowClass"
        >
          <template #badges="{ rowData }">
            <span v-for="r in rowData.user_roles" :key="r.id" class="badge theme-primary me-1">{{
              formatRole(r.role_id)
            }}</span>
          </template>
          <template #sapeur="{ rowData }">
            {{ rowData.nom_prenom }}
            <span v-if="rowData?.civil" class="badge theme-info ms-1">
              <font-awesome-icon :icon="['far', 'handshake']" /> Civil
            </span>
          </template>
          <template #actions="{ rowData }">
            <button
              v-if="hasEditPermission"
              aria-label="Modifier"
              class="btn-sm btn-outline theme-primary border-0"
              @click="edit(rowData)"
            >
              <font-awesome-icon :icon="['far', 'edit']" />
            </button>
          </template>
        </base-table>
      </template>
    </base-card>
  </div>
</template>
