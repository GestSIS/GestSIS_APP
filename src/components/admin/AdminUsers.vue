<script setup>
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { useModalStore } from "../../stores/common/Modal";
import { useAdminStore } from "../../stores/admin/Admin";
import { useAuthStore } from "../../stores/auth/Auth";
import { useSubmit } from "../../composables/useSubmit.js";

const router = useRouter();
const adminStore = useAdminStore();
const authStore = useAuthStore();

const loading = ref(true);
const loadOrganisations = adminStore.loadAllOrganisations();
const loadUsers = adminStore.loadAllUsers();

Promise.all([loadOrganisations, loadUsers])
  .then(() => (loading.value = false))
  .catch(() => (loading.value = false));

const users = computed(() => adminStore.users);
const organisations = computed(() => adminStore.organisations);

const showDisabled = ref(false);
const filteredUsers = computed(() =>
  users.value.filter((u) => showDisabled.value || u.disabled_at == null),
);

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const impersonateUser = async (user) => {
  const { ok } = await submit(() => authStore.impersonate(user.id), "Erreur lors de l'usurpation");
  if (ok) {
    router.push({ name: "accueil" });
  }
};
const editUser = (user) => showModal({ component: "ModalUser", data: user });
const deleteUser = async (user) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cet utilisateur ?",
      "Attention, l'action est irréversible et l'utilisateur devra recréer un compte pour utiliser GestSIS.",
    )
  ) {
    await submit(
      () => adminStore.deleteUser(user?.id),
      "Erreur lors de la suppression",
      "Utilisateur supprimé",
    );
  }
};

const fields = [
  { title: "id", key: "id" },
  { title: "name", key: "name" },
  { title: "email", key: "email" },
  { title: "admin", key: "admin", type: Boolean },
  { title: "2FA", key: "two_factor_enabled", type: Boolean },
  { title: "sapeur", key: "sapeur", slot: "liste" },
  { title: "created_at", key: "created_at", type: Date },
  { title: "email_verified_at", key: "email_verified_at", type: Date },
  { title: "pending_deactivation_at", key: "pending_deactivation_at", type: Date },
  { title: "disabled_at", key: "disabled_at", type: Date },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <base-card title="Utilisateurs" class="col-12">
    <template #header>
      <div class="form-field mb-3">
        <div class="switch">
          <input
            role="switch"
            switch
            id="switch-show-disabled"
            v-model="showDisabled"
            type="checkbox"
          />
        </div>
        <label for="switch-show-disabled">Afficher les comptes désactivés</label>
      </div>
    </template>
    <template #body-table>
      <base-table
        ref="table"
        :fields="fields"
        :loading="loading"
        :data="filteredUsers"
        :selectable="true"
        :hide-download="true"
        no-data="Aucun utilisateur"
      >
        <template #liste="{ value }">
          <span
            v-for="item in value"
            :key="item.id"
            class="badge me-1"
            :class="{
              'theme-primary': item.deactivated_at == null && item.pending_deactivation_at == null,
              'theme-warning': item.deactivated_at == null && item.pending_deactivation_at != null,
              'theme-danger': item.deactivated_at != null,
            }"
            >{{ organisations.find((o) => o.id == item.organisation_id)?.org_key }}</span
          >
        </template>
        <template #actions="{ rowData }">
          <router-link
            aria-label="Voir"
            class="btn-sm btn-outline theme-primary border-0"
            :to="{ name: 'admin-user', params: { id: rowData.id } }"
          >
            <font-awesome-icon :icon="['far', 'eye']" />
          </router-link>
          <button
            aria-label="Modifier"
            type="button"
            class="btn-sm btn-outline theme-primary border-0"
            @click="editUser(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
          <button
            type="button"
            class="btn-sm btn-outline theme-primary border-0"
            :disabled="isSubmitting || rowData.id === authStore.user?.id"
            :title="
              rowData.id === authStore.user?.id
                ? 'Vous ne pouvez pas usurper votre propre identité'
                : 'Usurper l\'identité'
            "
            @click="impersonateUser(rowData)"
          >
            <font-awesome-icon :icon="['fas', 'user-secret']" />
          </button>
          <button
            aria-label="Supprimer"
            :disabled="isSubmitting"
            type="button"
            class="btn-sm btn-outline theme-danger border-0"
            @click="deleteUser(rowData)"
          >
            <font-awesome-icon :icon="['far', 'trash-alt']" />
          </button>
        </template>
        <template #foot="{ colspan }">
          <tr>
            <th :colspan="colspan">Nb : {{ filteredUsers.length }}</th>
          </tr>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
