<script setup>
import { computed, ref, watch } from "vue";
import { useRouter } from "vue-router";
import AdminService from "../../services/AdminService";
import { useModalStore } from "../../stores/common/Modal";
import { useAdminStore } from "../../stores/admin/Admin";
import { useAuthStore } from "../../stores/auth/Auth";
import { useSubmit } from "../../composables/useSubmit.js";

const { id } = defineProps({
  id: {
    type: Number,
    required: true,
  },
});

const router = useRouter();
const adminStore = useAdminStore();
const authStore = useAuthStore();

const user = ref({});
const loadOrganisations = adminStore.loadAllOrganisations();
const loadRoles = adminStore.loadAllRoles();
adminStore.loadAllUsers();

const loadUser = () => {
  return AdminService.getUser({ id }).then((data) => {
    user.value = data;
  });
};

await Promise.all([loadOrganisations, loadRoles, loadUser()]);

// Vue Router réutilise ce composant quand on navigue entre deux URLs de la
// même route (seul `id` change) : sans ce watcher, l'UI garderait les
// données du précédent utilisateur affiché.
watch(
  () => id,
  () => loadUser(),
);

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("fr-CH").slice(0, 10) : "";

const organisations = computed(() => adminStore.organisations);
const roles = computed(() => adminStore.roles);

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();

// Une exemption dont la date de fin est passée reste enregistrée mais ne
// s'applique plus (voir User::isTwoFactorExempt côté Auth) : elle doit pouvoir
// être renouvelée directement, sans passer par une révocation.
const twoFactorExemptionActive = computed(
  () =>
    !!user.value.two_factor_exempt &&
    (!user.value.two_factor_exempt_until ||
      new Date(user.value.two_factor_exempt_until) > new Date()),
);

const grantTwoFactorExemption = () =>
  showModal({
    component: "ModalTwoFactorExemption",
    data: { user_id: user.value.id },
    callback: (data) => {
      user.value = { ...user.value, ...data };
    },
  });

const revokeTwoFactorExemption = async () => {
  const { ok } = await submit(
    () => adminStore.revokeTwoFactorExemption(user.value.id),
    "Erreur lors de la révocation",
    "Exemption révoquée",
  );
  if (ok) {
    user.value = {
      ...user.value,
      two_factor_exempt: false,
      two_factor_exempt_reason: null,
      two_factor_exempt_until: null,
    };
  }
};

// Durée maximale des sessions du compte, depuis le login (30 jours par
// défaut) : 90 jours pour une tablette ou un appareil partagé.
const sessionMaxDaysOptions = [
  { id: 30, designation: "30 jours (défaut)" },
  { id: 90, designation: "90 jours (tablette / appareil partagé)" },
];
const sessionMaxDays = computed({
  get: () => user.value.session_max_days ?? 30,
  // En cas d'échec, `user` n'est pas modifié : le select revient à la valeur enregistrée.
  set: async (maxDays) => {
    const { ok, data } = await submit(
      () => adminStore.updateSessionPolicy(user.value.id, maxDays),
      "Erreur lors de la mise à jour",
      "Durée des sessions mise à jour",
    );
    if (ok) {
      user.value = { ...user.value, ...data };
    }
  },
});

const revokeAllSessions = async () => {
  if (
    await confirm(
      "Déconnecter tous les appareils de cet utilisateur ?",
      "Chaque appareil devra se reconnecter avec le mot de passe (et le 2FA si actif). Utile en cas d'appareil perdu ou volé.",
    )
  ) {
    await submit(
      () => adminStore.revokeAllSessions(user.value.id),
      "Erreur lors de la déconnexion",
      "Tous les appareils ont été déconnectés",
    );
  }
};

const editUser = (user) => showModal({ component: "ModalUser", data: user });
const impersonateUser = async (user) => {
  const { ok } = await submit(() => authStore.impersonate(user.id), "Erreur lors de l'usurpation");
  if (ok) {
    router.push({ name: "accueil" });
  }
};

const computedDataRoles = computed(() =>
  (user.value.user_roles || []).map((ur) => {
    const role = roles.value.find((r) => r.id === ur.role_id);
    if (!role) return { ...ur, organisation: "N/A", role: "N/A" };
    return {
      ...ur,
      organisation: organisations.value.find((o) => o.id === role.organisation_id)?.nom || "N/A",
      role: role.nom,
    };
  }),
);
const computedDataSapeurs = computed(() =>
  (user.value.sapeur || []).map((e) => {
    return {
      ...e,
      organisation: organisations.value.find((o) => o.id === e.organisation_id)?.nom || "N/A",
    };
  }),
);

const ajouterRole = () =>
  showModal({
    component: "ModalAdminUserRole",
    data: { user_id: user.value.id },
    callback: loadUser,
  });
const supprimerRole = async (userRole) => {
  if (
    !(await confirm(
      "Voulez-vous vraiment enlever ce rôle à cet utilisateur ?",
      "Attention, l'action est irréversible.",
    ))
  ) {
    return;
  }
  const { ok } = await submit(
    () => adminStore.removeUserRole(userRole),
    "Erreur lors de la suppression",
    "Rôle supprimé",
  );
  if (ok) {
    loadUser();
  }
};
const supprimerSapeur = async (sapeurLink) => {
  if (
    !(await confirm(
      "Voulez-vous vraiment supprimer ce lien sapeur ?",
      "Attention, l'action est irréversible.",
    ))
  ) {
    return;
  }
  const { ok } = await submit(
    () => adminStore.removeSapeur(sapeurLink),
    "Erreur lors de la suppression",
    "Lien sapeur supprimé",
  );
  if (ok) {
    loadUser();
  }
};

const fieldsRoles = [
  { title: "id", key: "id" },
  { title: "organisation", key: "organisation", slot: "organisation" },
  { title: "role", key: "role" },
  { title: "Actions", slot: "actions" },
];
const fieldsSapeurs = [
  { title: "id", key: "id" },
  { title: "organisation", key: "organisation", slot: "organisation" },
  { title: "sapeur_id", key: "sapeur_id" },
  { title: "pending_deactivation_at", key: "pending_deactivation_at", type: Date },
  { title: "deactivated_at", key: "deactivated_at", type: Date },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <div class="row">
    <div class="col-md-4">
      <base-card title="Données">
        <template #header>
          <div>
            <button
              type="button"
              class="btn btn-outline-primary me-1"
              :disabled="isSubmitting || user.id === authStore.user?.id"
              :title="
                user.id === authStore.user?.id
                  ? 'Vous ne pouvez pas usurper votre propre identité'
                  : 'Usurper l\'identité'
              "
              @click="impersonateUser(user)"
            >
              <font-awesome-icon :icon="['fas', 'user-secret']" />
            </button>
            <button class="btn btn-primary" @click="editUser(user)">Modifier</button>
          </div>
        </template>
        <template #body>
          <base-input v-model="user.id" label="id" disabled readonly class="mb-3" />
          <base-input v-model="user.name" label="name" disabled readonly class="mb-3" />
          <base-input v-model="user.email" label="Email" disabled readonly class="mb-3" />
          <div class="mb-3">
            <input
              id="admin"
              v-model="user.admin"
              name="user-admin"
              type="checkbox"
              disabled
              class="form-check-input"
            />
            <label for="admin" class="ms-1">Admin</label>
          </div>
          <base-input
            :model-value="formatDate(user.pending_deactivation_at)"
            label="pending_deactivation_at"
            disabled
            readonly
            class="mb-3"
          />
          <base-input
            :model-value="formatDate(user.disabled_at)"
            label="disabled_at"
            disabled
            readonly
            class="mb-3"
          />
          <div class="mb-3">
            <label>2FA</label>
            <div>
              <span v-if="user.two_factor_enabled" class="badge bg-success">Activé</span>
              <span v-else class="badge bg-secondary">Désactivé</span>
              <span v-if="twoFactorExemptionActive" class="badge bg-info ms-1">
                Exempté<template v-if="user.two_factor_exempt_until">
                  jusqu'au {{ formatDate(user.two_factor_exempt_until) }}</template
                >
              </span>
              <span v-else-if="user.two_factor_exempt" class="badge bg-warning text-dark ms-1">
                Exemption expirée le {{ formatDate(user.two_factor_exempt_until) }}
              </span>
            </div>
            <p v-if="user.two_factor_exempt_reason" class="text-body-secondary small mb-1 mt-1">
              {{ user.two_factor_exempt_reason }}
            </p>
            <button
              v-if="!twoFactorExemptionActive"
              type="button"
              class="btn btn-sm btn-outline-secondary mt-1 me-1"
              @click="grantTwoFactorExemption"
            >
              {{ user.two_factor_exempt ? "Renouveler l'exemption" : "Exempter du 2FA" }}
            </button>
            <button
              v-if="user.two_factor_exempt"
              :disabled="isSubmitting"
              type="button"
              class="btn btn-sm btn-outline-danger mt-1"
              @click="revokeTwoFactorExemption"
            >
              Révoquer l'exemption
            </button>
          </div>
          <div class="mb-3">
            <base-select
              v-model="sessionMaxDays"
              :options="sessionMaxDaysOptions"
              label="Durée maximale des sessions"
            />
            <p class="text-body-secondary small mb-1 mt-1">
              Au-delà, l'utilisateur doit se reconnecter (2FA compris), même s'il utilise
              l'application tous les jours.
            </p>
            <button
              type="button"
              class="btn btn-sm btn-outline-danger mt-1"
              :disabled="isSubmitting"
              @click="revokeAllSessions"
            >
              Déconnecter tous les appareils
            </button>
          </div>
        </template>
      </base-card>
    </div>
    <div class="col-md-4">
      <base-card title="Roles">
        <template #header>
          <button class="btn btn-primary" @click="ajouterRole">Ajouter</button>
        </template>
        <template #body-table>
          <base-table
            ref="table"
            :fields="fieldsRoles"
            :data="computedDataRoles"
            :selectable="true"
            :hide-download="true"
            no-data="Aucun rôle attribué"
          >
            <template #organisation="{ rowData }">
              <router-link
                :to="{ name: 'admin-organisation-detail', params: { id: rowData.organisation_id } }"
                class="badge bg-primary text-decoration-none me-1"
              >
                {{ rowData.organisation }}
                <font-awesome-icon :icon="['fas', 'up-right-from-square']" class="ms-1" />
              </router-link>
            </template>
            <template #actions="{ rowData }">
              <button
                aria-label="Supprimer"
                :disabled="isSubmitting"
                type="button"
                class="btn btn-outline-danger border-0"
                @click="supprimerRole(rowData)"
              >
                <font-awesome-icon :icon="['far', 'trash-alt']" />
              </button>
            </template>
            <template #foot="{ colspan }">
              <tr>
                <th :colspan="colspan">Nb roles: {{ user.user_roles?.length }}</th>
              </tr>
            </template>
          </base-table>
        </template>
      </base-card>
    </div>
    <div class="col-md-4">
      <base-card title="Sapeurs">
        <template #body-table>
          <base-table
            ref="table"
            :fields="fieldsSapeurs"
            :data="computedDataSapeurs"
            :selectable="true"
            :hide-download="true"
            no-data="Aucun sapeur lié"
          >
            <template #organisation="{ rowData }">
              <router-link
                :to="{ name: 'admin-organisation-detail', params: { id: rowData.organisation_id } }"
                class="badge bg-primary text-decoration-none me-1"
              >
                {{ rowData.organisation }}
                <font-awesome-icon :icon="['fas', 'up-right-from-square']" class="ms-1" />
              </router-link>
            </template>
            <template #actions="{ rowData }">
              <button
                aria-label="Supprimer"
                :disabled="isSubmitting"
                type="button"
                class="btn btn-outline-danger border-0"
                @click="supprimerSapeur(rowData)"
              >
                <font-awesome-icon :icon="['far', 'trash-alt']" />
              </button>
            </template>
            <template #foot="{ colspan }">
              <tr>
                <th :colspan="colspan">Nb sapeur: {{ user.sapeur?.length }}</th>
              </tr>
            </template>
          </base-table>
        </template>
      </base-card>
    </div>
  </div>
</template>
