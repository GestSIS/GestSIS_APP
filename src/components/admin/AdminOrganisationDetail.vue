<script setup>
import { computed, ref, watch } from "vue";
import { useRouter } from "vue-router";
import AdminService from "../../services/AdminService";
import { useModalStore } from "../../stores/common/Modal";
import { useAuthStore } from "../../stores/auth/Auth";
import { useSubmit } from "../../composables/useSubmit.js";

const router = useRouter();
const authStore = useAuthStore();

const { id } = defineProps({
  id: {
    type: Number,
    required: true,
  },
});

const organisation = ref({});

const loadOrganisation = () => {
  return AdminService.getOrganisation({ id }).then((data) => {
    organisation.value = data;
  });
};

await loadOrganisation();

// Vue Router réutilise ce composant quand on navigue entre deux URLs de la
// même route (seul `id` change) : sans ce watcher, l'UI garderait les
// données du SIS précédemment affiché.
watch(
  () => id,
  () => {
    loadOrganisation();
  },
);

const { showModal } = useModalStore();
const editOrganisation = () =>
  showModal({
    component: "ModalOrganisation",
    data: organisation.value,
    callback: loadOrganisation,
  });
const { isSubmitting, submit } = useSubmit();

const impersonateUser = async (user) => {
  const { ok } = await submit(
    () => authStore.impersonate(user.user_id),
    "Erreur lors de l'usurpation",
  );
  if (ok) {
    router.push({ name: "accueil" });
  }
};

const computedDataUsers = computed(() => {
  const usersById = {};

  (organisation.value.roles || []).forEach((role) => {
    (role.user_roles || []).forEach((ur) => {
      usersById[ur.user_id] ??= {
        id: ur.user_id,
        user_id: ur.user_id,
        name: ur.user?.name || "N/A",
        email: ur.user?.email || "N/A",
        roles: [],
        sapeurs: [],
      };
      usersById[ur.user_id].roles.push({ id: `role-${ur.id}`, nom: role.nom });
    });
  });

  // Un utilisateur peut n'avoir aucun rôle et n'apparaître que via un lien
  // sapeur actif (ex: sapeur simple sans rôle de gestion) — sans ce merge il
  // resterait invisible sur la fiche du sis. Le lien sapeur n'est pas un
  // rôle : il a sa propre colonne (mapping sapeur_id), pas un badge "sapeur"
  // mélangé dans la colonne rôle.
  (organisation.value.sapeurs || []).forEach((sapeurLink) => {
    usersById[sapeurLink.user_id] ??= {
      id: sapeurLink.user_id,
      user_id: sapeurLink.user_id,
      name: sapeurLink.user?.name || "N/A",
      email: sapeurLink.user?.email || "N/A",
      roles: [],
      sapeurs: [],
    };
    usersById[sapeurLink.user_id].sapeurs.push({
      id: sapeurLink.id,
      sapeur_id: sapeurLink.sapeur_id,
    });
  });

  return Object.values(usersById);
});

const fields = [
  { title: "id", key: "id" },
  { title: "name", key: "name" },
  { title: "email", key: "email" },
  { title: "role", key: "roles", slot: "badges" },
  { title: "sapeur", key: "sapeurs", slot: "sapeurBadges" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <div class="row">
    <div class="md:col-4">
      <base-card title="Données">
        <template #header>
          <button class="btn-solid theme-primary" @click="editOrganisation">Modifier</button>
        </template>
        <template #body>
          <base-input v-model="organisation.id" disabled label="id" />
          <base-input v-model="organisation.org_key" disabled label="org_key" />
          <base-input v-model="organisation.nom" disabled label="nom" />
          <base-input v-model="organisation.abreviation" disabled label="abreviation" />
          <base-checkbox v-model="organisation.mobile" label="Mobile" disabled />
        </template>
      </base-card>
    </div>
    <div class="md:col-8">
      <base-card title="Utilisateurs">
        <template #body-table>
          <base-table
            ref="table"
            :fields="fields"
            :data="computedDataUsers"
            :selectable="true"
            :hide-download="true"
            no-data="Aucun utilisateur"
          >
            <template #badges="{ rowData }">
              <span v-for="r in rowData.roles" :key="r.id" class="badge theme-primary me-1">{{
                r.nom
              }}</span>
            </template>
            <template #sapeurBadges="{ rowData }">
              <span v-for="s in rowData.sapeurs" :key="s.id" class="badge theme-secondary me-1"
                >sap:{{ s.sapeur_id }}</span
              >
            </template>
            <template #actions="{ rowData }">
              <router-link
                aria-label="Voir"
                class="btn-sm btn-outline theme-primary border-0"
                :to="{ name: 'admin-user', params: { id: rowData.user_id } }"
              >
                <font-awesome-icon :icon="['far', 'eye']" />
              </router-link>
              <button
                type="button"
                class="btn-sm btn-outline theme-primary border-0"
                :disabled="isSubmitting || rowData.user_id === authStore.user?.id"
                :title="
                  rowData.user_id === authStore.user?.id
                    ? 'Vous ne pouvez pas usurper votre propre identité'
                    : 'Usurper l\'identité'
                "
                @click="impersonateUser(rowData)"
              >
                <font-awesome-icon :icon="['fas', 'user-secret']" />
              </button>
            </template>
            <template #foot="{ colspan }">
              <tr>
                <th :colspan="colspan">Nb utilisateurs: {{ computedDataUsers.length }}</th>
              </tr>
            </template>
          </base-table>
        </template>
      </base-card>
    </div>
  </div>
</template>
