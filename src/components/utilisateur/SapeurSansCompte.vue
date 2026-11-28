<script setup>
import { computed, ref } from "vue";
import { useAuthStore } from "../../stores/auth/Auth.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { STATUT } from "../../tools/sapeur.js";

const sapeurStore = useSapeurStore();
const authStore = useAuthStore();

const loadUsers = authStore.fetchUsers();
const loadSapeurs = sapeurStore.fetchSapeurs();

const loading = ref(true);
Promise.all([loadUsers, loadSapeurs]).then(() => (loading.value = false));

const filters = ref({
  sapeur: "",
  email: "",
});

const oragnisationId = computed(() => authStore.organisation.activeId);
const users = computed(() => authStore.users);
const sapeurs = computed(() => sapeurStore.liste);

const computedData = computed(() => {
  const sapeurIds = new Set(
    users.value.flatMap((u) =>
      u.sapeur.filter((s) => s.organisation_id == oragnisationId.value).map((s) => s.sapeur_id),
    ),
  );
  return sapeurs.value
    .filter((s) => s.statut_sapeur === STATUT.ACTIF)
    .filter((s) => !sapeurIds.has(s.id))
    .filter((s) =>
      s.nom_prenom
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .includes(
          filters.value.sapeur
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase(),
        ),
    )
    .filter((s) =>
      (s.email ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .includes(
          filters.value.email
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase(),
        ),
    );
});

const fields = [
  { title: "Sapeur", key: "nom_prenom" },
  { title: "Email", key: "email" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <div class="col-12 md:col-6 xl:col-3">
    <base-card title="Filtres">
      <template #body>
        <form>
          <div class="row">
            <div class="md:col-6">
              <input
                v-model="filters.sapeur"
                type="text"
                placeholder="Sapeur"
                class="form-control form-control-sm"
              />
            </div>
            <div class="md:col-6">
              <input
                v-model="filters.email"
                type="text"
                placeholder="Email"
                class="form-control form-control-sm"
              />
            </div>
          </div>
        </form>
      </template>
    </base-card>
  </div>
  <div class="md:col-12">
    <base-card title="Liste des sapeurs n'ayant pas créé de compte">
      <template #header>
        <a
          class="btn-outline theme-primary"
          :href="
            'mailto:' +
            computedData
              .map((s) => s.email)
              .filter((s) => s && s != null)
              .join(';')
          "
        >
          Email
        </a>
      </template>
      <template #body-table>
        <base-table
          :loading="loading"
          :fields="fields"
          no-data="Aucun sapeur à afficher"
          :data="computedData"
          show-count
          :selectable="true"
        >
          <template #actions="{ rowData }">
            <a
              aria-label="Envoyer un e-mail"
              class="btn-sm btn-outline theme-primary border-0"
              :href="'mailto:' + rowData.email"
            >
              <font-awesome-icon :icon="['fas', 'envelope']" />
            </a>
          </template>
        </base-table>
      </template>
    </base-card>
  </div>
</template>
