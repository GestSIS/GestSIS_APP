<script setup>
import { computed } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useAuthStore } from "../../stores/auth/Auth.js";
import { useSubmit } from "../../composables/useSubmit.js";

const authStore = useAuthStore();

const loadPermissions = authStore.fetchPermissions();
const loadRoles = authStore.fetchRoles();

await Promise.all([loadPermissions, loadRoles]);

const moduleMapping = (key) => {
  // Permet d'améliorer certains textes à afficher
  const mapping = {
    controle_medical: "Contrôles médicaux",
    comptabilite: "Comptabilité",
    organisation: "Groupes",
    sis: "Config générale",
    materiel: "Matériel",
    fiche_travail: "Fiche de travail",
    facture: "Facturation",
  };
  return mapping[key] ?? key;
};
const permissionMapping = (key) => {
  // Permet d'améliorer certains textes à afficher
  const mapping = {
    saisie_perso: "Saisie perso",
    saisie_commune: "Saisie commune",
  };
  return mapping[key] ?? key;
};

// Une ligne par permission, groupée par module, une colonne booléenne par rôle
const computedData = computed(() =>
  Object.values(
    authStore.permissions
      .slice()
      .sort((a, b) => a.tri - b.tri)
      .reduce((acc, p) => {
        const [module, permission] = p.api_key.split(".");
        acc[module] ??= { key: module, label: moduleMapping(module), data: [] };
        acc[module].data.push({
          id: p.id,
          permission: permissionMapping(permission),
          description: p.description,
          ...Object.fromEntries(
            authStore.roles.map((r) => [
              `role-${r.id}`,
              r.permission_roles.some((rp) => parseInt(rp.permission_id) === p.id),
            ]),
          ),
        });
        return acc;
      }, {}),
  ),
);

const fields = computed(() => [
  {
    title: "Permission",
    key: "permission",
    slot: "permission",
    // Garde la colonne dans l'export CSV (les colonnes slot sans formatter en sont exclues)
    formatter: (value, row) => `${value} - ${row.description}`,
  },
  ...authStore.roles.map((r) => ({ title: r.nom, key: `role-${r.id}`, type: Boolean })),
]);

const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const edit = (role) =>
  showModal({
    component: "ModalRole",
    data: { ...role, permissions: role.permission_roles.map((p) => parseInt(p.permission_id)) },
  });
const newRole = () => showModal({ component: "ModalRole", data: {} });
const remove = async (role) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce rôle ?",
      "Attention, la suppression d'un rôle est irréversible ! Les utilisateurs ayant ce rôle perdront ces permissions.",
    )
  ) {
    await submit(
      () => authStore.deleteRole(role.id),
      "Erreur lors de la suppression du rôle.",
      "Rôle supprimé.",
    );
  }
};
</script>

<template>
  <base-card title="Rôles" class="carte-roles">
    <template #header>
      <button type="button" class="btn btn-primary" @click="newRole">Nouveau rôle</button>
    </template>
    <template #body-table>
      <base-table
        class="tableau-roles"
        :grouped-data="computedData"
        :fields="fields"
        :sortable="false"
      >
        <template #head>
          <thead>
            <tr>
              <th scope="col" class="align-bottom">Permission</th>
              <th v-for="r in authStore.roles" :key="r.id" scope="col" class="text-center">
                <div>{{ r.nom }}</div>
                <div class="small fw-normal text-body-secondary">{{ r.description }}</div>
              </th>
            </tr>
            <tr>
              <th scope="row"></th>
              <td v-for="r in authStore.roles" :key="r.id" class="text-center text-nowrap">
                <button
                  :aria-label="`Modifier ${r.nom}`"
                  type="button"
                  class="btn btn-outline-primary border-0"
                  @click="edit(r)"
                >
                  <font-awesome-icon :icon="['far', 'edit']" />
                </button>
                <button
                  :aria-label="`Supprimer ${r.nom}`"
                  :disabled="isSubmitting"
                  type="button"
                  class="btn btn-outline-danger border-0"
                  @click="remove(r)"
                >
                  <font-awesome-icon :icon="['far', 'trash-alt']" />
                </button>
              </td>
            </tr>
          </thead>
        </template>
        <template #groupeHeader="{ label }">
          <span class="text-capitalize">{{ label }}</span>
        </template>
        <template #permission="{ value, rowData }">
          <div class="text-capitalize">{{ value }}</div>
          <div class="small text-body-secondary">{{ rowData.description }}</div>
        </template>
      </base-table>
    </template>
  </base-card>
</template>

<style scoped>
/* Le tableau défile dans la carte : l'en-tête sticky reste visible quel que soit le navigateur */
.carte-roles :deep(.table-responsive) {
  max-height: 75vh;
  overflow: auto;
}

.tableau-roles :deep(thead) {
  position: sticky;
  top: 0;
  z-index: 12;
  background-color: var(--bs-table-bg);
}
</style>
