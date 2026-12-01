<script setup>
import { computed, ref } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSisParamStore } from "../../stores/params/SisParam.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useAuthStore } from "../../stores/auth/Auth.js";
import SisParamService from "../../services/SisParamService";
import permissions from "../../composables/permissions.js";

import Api from "/src/http/Request";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { STATUT } from "../../tools/sapeur.js";

const localiteStore = useLocaliteStore();
const sisParamStore = useSisParamStore();
const sapeurStore = useSapeurStore();
const loadLocalites = localiteStore.fetchLocalites();
const loadSapeurs = sapeurStore.fetchSapeurs();
const loadParams = sisParamStore.fetchParams();
const loadContacts = sisParamStore.fetchContacts();

await Promise.all([loadLocalites, loadSapeurs, loadParams, loadContacts]);
await localiteStore.fetchLocalitesSis();

const logo = ref(null);
const logoUrl = ref("");
const loadingLogo = ref(true);
const { errors, isSubmitting, submit } = useSubmit();
const fields = [
  { title: "Npa", key: "npa" },
  { title: "Localité", key: "localite" },
];
const listes = [
  { id: "news", designation: "Newsletter" },
  { id: "facturation", designation: "Facturation" },
];

const hasConfigGeneralPermission = useHasPermission(permissions.SIS.CONFIG);
const authStore = useAuthStore();
const activeSisKey = computed(() => authStore.organisation.activeKey);
const params = computed(() => sisParamStore.params);
const contacts = computed(() => sisParamStore.contacts);
const localites = computed(() => localiteStore.liste);
const localitesSis = computed(() =>
  localiteStore.listeSis.map((l) => ({
    id: l,
    npa: localiteStore.liste.find((e) => e.id == l)?.npa,
    localite: localiteStore.liste.find((e) => e.id == l)?.designation,
  })),
);
const sapeurs = computed(() =>
  sapeurStore.liste.filter((s) => s.statut_sapeur === STATUT.ACTIF).sort((a, b) => a.tri - b.tri),
);

const sisParam = ref({});
sisParam.value = { ...params.value };

const { confirm, showModal } = useModalStore();
const formatLocalite = (localite) => localite?.designation;
const addContact = (liste) =>
  showModal({
    component: "ModalSisContact",
    data: liste,
  });
const removeContact = async (contact) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cet email ?",
      "Attention, cet email ne recevra plus les emails de cette liste de diffusion !",
    )
  ) {
    await submit(
      () => sisParamStore.removeSisContact(contact.id),
      "Erreur lors de la suppression de l'email.",
      "Email supprimé.",
    );
  }
};

const updateLocalitesSis = () => {
  const callback = (res) => {
    if (!res) {
      return;
    }
    const { ajoute, supprime } = res;
    // Retournée à la modale : elle reste ouverte et affiche l'erreur en cas d'échec
    return Promise.all([
      ajoute.length ? localiteStore.addLocalitesSis(ajoute) : null,
      supprime.length ? localiteStore.removeLocalitesSis(supprime) : null,
    ]);
  };

  showModal({
    component: "ModalLocaliteSelect",
    callback,
    size: 1,
    data: { ids: localitesSis.value.map((l) => l?.id ?? l) },
  });
};
const save = async () => {
  await submit(
    () => sisParamStore.updateSisParams(sisParam.value),
    "Erreur lors de l'enregistrement",
    "Modifications enregistrées",
  );
};
const loadSisLogo = () => {
  const timestamp = new Date().getTime();
  logoUrl.value = Api.API_URL + "/sis-logo/" + activeSisKey.value + "?t=" + timestamp;
  loadingLogo.value = false;
};
loadSisLogo();

const notify = useNotification();
const saveLogo = async () => {
  if (!logo.value) {
    notify.warning("Veuillez sélectionner un logo");
    return;
  }
  const { ok } = await submit(
    () => SisParamService.updateLogo(logo.value),
    "Erreur lors de l'enregistrement",
    "Modifications enregistrées",
  );
  if (ok) {
    loadSisLogo();
  }
};
</script>

<template>
  <div class="row">
    <div class="col-sm-12 col-xl-6">
      <base-card title="General">
        <template #header>
          <button
            :disabled="isSubmitting"
            v-if="hasConfigGeneralPermission"
            type="button"
            class="btn btn-primary"
            @click="save()"
          >
            Enregister
          </button>
        </template>
        <template #body>
          <base-input
            v-model="sisParam.nom"
            label="Nom du SIS"
            :disabled="!hasConfigGeneralPermission"
            :error="errors['nom']"
            class="mb-3"
          />
          <div class="row mb-3">
            <div class="col-8">
              <base-input
                v-model="sisParam.district"
                label="District"
                :disabled="!hasConfigGeneralPermission"
                :error="errors['district']"
              />
            </div>
            <div class="col-4">
              <base-input
                v-model="sisParam.no_arrondissement"
                label="No arrondissement"
                :disabled="!hasConfigGeneralPermission"
                :error="errors['no_arrondissement']"
              />
            </div>
          </div>
          <div class="row mb-3">
            <div class="col-8">
              <base-input
                v-model="sisParam.rue"
                label="Rue"
                :disabled="!hasConfigGeneralPermission"
                :error="errors['rue']"
              />
            </div>
            <div class="col-4">
              <base-input
                v-model="sisParam.numero"
                label="Numéro"
                :disabled="!hasConfigGeneralPermission"
                :error="errors['numero']"
              />
            </div>
          </div>
          <base-select
            v-model="sisParam.localite_id"
            class="mb-3"
            label="Localité"
            :formatter="formatLocalite"
            :options="localites"
            :error="errors['localite_id']"
            :disabled="!hasConfigGeneralPermission"
          />
          <base-select
            v-model="sisParam.sapeur_id"
            class="mb-3"
            label="Commandant"
            display-key="nom_prenom"
            :options="sapeurs"
            :error="errors['sapeur_id']"
            :disabled="!hasConfigGeneralPermission"
          />
          <div class="row mb-3">
            <div class="col-6">
              <base-input
                v-model="sisParam.telephone"
                label="Téléphone"
                :disabled="!hasConfigGeneralPermission"
                :error="errors['telephone']"
              />
            </div>
            <div class="col-6">
              <base-input
                v-model="sisParam.email"
                label="Email"
                :disabled="!hasConfigGeneralPermission"
                :error="errors['email']"
              />
            </div>
          </div>
          <div class="row mb-3">
            <div class="col-6">
              <base-input
                v-model="sisParam.iban"
                label="Iban"
                :disabled="!hasConfigGeneralPermission"
                :error="errors['iban']"
              />
            </div>
            <div class="col-6">
              <base-input
                v-model="sisParam.bic"
                label="BIC"
                :disabled="!hasConfigGeneralPermission"
                :error="errors['bic']"
              />
            </div>
          </div>
        </template>
      </base-card>
      <base-card title="Listes de diffusion">
        <template #body>
          <div v-for="liste in listes" :key="liste.id" class="mb-2">
            <h5>{{ liste.designation }}</h5>
            <div class="input-group">
              <div
                class="form-control"
                :class="{
                  'is-invalid': contacts.filter((c) => c.liste == liste.id).length === 0,
                }"
              >
                <template v-if="contacts.filter((c) => c.liste == liste.id).length === 0"
                  >1 email minimum requis</template
                >
                <span
                  v-for="c in contacts.filter((c) => c.liste == liste.id)"
                  :key="c.id"
                  class="badge text-bg-primary me-2"
                >
                  {{ c.email }}
                  <span
                    v-if="hasConfigGeneralPermission"
                    class="badge text-bg-danger m-1"
                    @click="removeContact(c)"
                  >
                    <font-awesome-icon :icon="['fas', 'x']" />
                  </span>
                </span>
              </div>
              <button
                v-if="hasConfigGeneralPermission"
                aria-label="Ajouter un contact"
                class="btn btn-outline-primary"
                @click="addContact(liste)"
              >
                <font-awesome-icon :icon="['fas', 'plus']" />
              </button>
            </div>
          </div>
        </template>
      </base-card>
    </div>
    <div class="col-sm-12 col-xl-6">
      <base-card title="Logo">
        <template v-if="hasConfigGeneralPermission" #body>
          <base-input-file v-model="logo" aria-label="Logo" accept="image/*">
            <template #append>
              <button :disabled="isSubmitting" class="btn btn-primary" @click="saveLogo">
                save
              </button>
            </template>
          </base-input-file>
        </template>
        <template #default>
          <div class="card-body d-flex justify-content-center">
            <div v-if="loadingLogo" class="spinner-border" role="status">
              <span class="visually-hidden">Chargement...</span>
            </div>
            <img
              v-else
              class="img-thumbnail img-responsive"
              :src="loadingLogo ? '' : logoUrl"
              alt="Logo"
            />
          </div>
        </template>
      </base-card>
      <base-card title="Localités du sis">
        <template #header>
          <button
            v-if="hasConfigGeneralPermission"
            type="button"
            class="btn btn-primary"
            @click="updateLocalitesSis()"
          >
            Modifier
          </button>
        </template>
        <template #body-table>
          <base-table
            :data="localitesSis"
            :fields="fields"
            no-data="Aucune localité de configuré pour le SIS"
          />
        </template>
      </base-card>
    </div>

    <!-- <div class="col-sm-12 col-xl-6">
      <div class="card">
        <div class="card-header d-flex justify-content-between">
          <h3 class="card-title">TODO:</h3>
        </div>
        <div class="card-body">
          <div>
            <h5>Paramètres Statique pour admin du système</h5>
            <ul>
              <li>Type de téléphone</li>
              <li>Civilites</li>
              <li>Localites et communes</li>
              <li>Stat fédéral</li>
              <li>Permis</li>
              <li>Unites</li>
            </ul>
          </div>
          <div>
            <h5>Sapeur</h5>
            <ul>
              <li>Nombre de numéro max par sapeur</li>
            </ul>
          </div>
        </div>
      </div>
    </div> -->
  </div>
</template>
