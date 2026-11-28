<script setup>
import { computed, ref, watchEffect } from "vue";
import { useBaseDataStore } from "../../stores/common/BaseData.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useModalStore } from "../../stores/common/Modal.js";
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { formatPhoneNumber } from "../../tools/formatters.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { STATUT } from "../../tools/sapeur.js";

const baseDataStore = useBaseDataStore();
const sapeurStore = useSapeurStore();
const { isSubmitting, submit } = useSubmit();
// Les numéros arrivent avec la fiche du sapeur (fetchSapeur) : chargement en cours tant que
// la fiche en mémoire est celle d'un autre sapeur.
const loading = computed(() => sapeurStore.active.data?.id != sapeurStore.active.id);
await baseDataStore.fetchTelephoneTypes();

const telephonesData = ref([]);
const telephones = computed({
  get: () => telephonesData.value,
  set: (tels) => {
    tels.forEach((t, i) => (t.priorite = i + 1));
    telephonesData.value = tels.sort((t1, t2) => t1.priorite - t2.priorite);
  },
});

const activeSapeurTelephones = computed(() =>
  sapeurStore.active.telephones.slice(0).sort((t1, t2) => t1.priorite - t2.priorite),
);
watchEffect(
  () => (telephonesData.value = (activeSapeurTelephones.value || []).map((t) => ({ ...t }))),
);

// Colonne RTA pour qui est ou a été sapeur
const estSapeur = computed(() => sapeurStore.active.data.statut_sapeur !== STATUT.JAMAIS);
const telephoneTypes = computed(() => baseDataStore.telephoneTypes);

const hasEditPermission = useHasPermission(permissions.SAPEUR.MODIFICATION);
const { confirm } = useModalStore();

const saveTelephones = async () => {
  const savedTelephones = [...telephones.value];
  // Les requêtes ne partent qu'au moment du submit (sinon elles échappent au blocage du double envoi)
  const operations = [];

  activeSapeurTelephones.value.forEach((t) => {
    //Suppression des numéros supprimé
    if (telephones.value.filter((t2) => t2.id === t.id).length === 0) {
      operations.push(() => sapeurStore.removeTelephoneSapeur(t.id));
    }
  });

  savedTelephones.forEach((t) => {
    //Numéros modifiés
    if (t.id !== null) {
      operations.push(() => sapeurStore.editTelephoneSapeur(t));
    }
    //Nouveaux numéros
    else {
      operations.push(() => sapeurStore.addTelephoneSapeur(t));
    }
  });

  await submit(
    () => Promise.all(operations.map((operation) => operation())),
    "Erreur lors de l'enregistrement",
    "Modifications enregistrées",
  );
};
const addTelephone = () => {
  if (telephonesData.value.length < 3) {
    telephones.value = [
      ...telephones.value,
      {
        id: null,
        telephone_type_id: telephoneTypes.value[0]?.id ?? null,
        rta: 0,
        priorite: telephones.value.length + 1,
      },
    ];
  }
};
const removeTelephone = async (tel) => {
  if (tel.id === null) {
    telephones.value = telephones.value.filter((t) => t.priorite !== tel.priorite);
    return;
  }
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce numéro de téléphone ?",
      "Attention, la suppression d'un numéro de téléphone est irréversible une fois enregistrée !",
    )
  ) {
    telephones.value = telephones.value.filter((t) => t.priorite !== tel.priorite);
  }
};

const fields = computed(() => [
  {
    title: "Priorité",
    key: "priorite",
    titleClass: telephones.value.length <= 1 ? "d-none" : "",
    columnClass: telephones.value.length <= 1 ? "d-none" : "text-center",
  },
  { title: "Numéro", key: "numero", slot: "numero" },
  { title: "Type", key: "telephone_type_id", slot: "type" },
  ...(estSapeur.value
    ? [{ title: "RTA", key: "rta", slot: "rta", columnClass: "align-middle text-center" }]
    : []),
  ...(hasEditPermission.value
    ? [{ title: "Actions", slot: "actions", columnClass: "align-middle text-center" }]
    : []),
]);
</script>

<template>
  <!-- Téléphones -->
  <base-card title="Téléphones">
    <template #header>
      <button
        :disabled="isSubmitting"
        v-if="hasEditPermission"
        class="btn-solid theme-primary"
        @click.prevent="saveTelephones"
      >
        Enregistrer
      </button>
    </template>
    <template #body-table>
      <div v-if="loading" class="p-5 d-flex justify-content-center">
        <div class="spinner-border" role="status">
          <span class="visually-hidden">Chargement...</span>
        </div>
      </div>
      <base-table
        v-else
        class="table-sm"
        :fields="fields"
        :data="telephones"
        no-data="Aucun numéro enregistré"
        :hide-download="true"
      >
        <template v-if="estSapeur" #head>
          <thead>
            <tr>
              <th class="col-1" :class="{ 'd-none': telephones.length <= 1 }">Priorité</th>
              <th>Numéro</th>
              <th>Type</th>
              <th>
                RTA
                <font-awesome-icon
                  v-tooltip.bottom="'Cocher pour transmettre à la centrale d\'alarme RTA'"
                  class="ms-1"
                  :icon="['far', 'question-circle']"
                />
              </th>
              <th v-if="hasEditPermission" class="text-center">Actions</th>
            </tr>
          </thead>
        </template>
        <template #numero="{ rowData }">
          <input
            v-model="rowData.numero"
            @blur="rowData.numero = formatPhoneNumber(rowData.numero)"
            class="form-control form-control-sm"
            type="text"
            :readonly="!hasEditPermission"
            placeholder="..."
          />
        </template>
        <template #type="{ rowData }">
          <select
            v-model="rowData.telephone_type_id"
            class="form-control form-control-sm"
            :disabled="!hasEditPermission"
          >
            <option v-for="telType in telephoneTypes" :key="telType.id" :value="telType.id">
              {{ telType.type }}
            </option>
          </select>
        </template>
        <template #rta="{ rowData }">
          <input
            v-model="rowData.rta"
            type="checkbox"
            class="check"
            :disabled="!hasEditPermission"
          />
        </template>
        <template #actions="{ rowData }">
          <button
            aria-label="Supprimer"
            type="button"
            class="btn-sm btn-outline theme-danger border-0"
            required
            @click="removeTelephone(rowData)"
          >
            <font-awesome-icon :icon="['far', 'trash-alt']" />
          </button>
        </template>
      </base-table>
      <button
        v-if="hasEditPermission"
        type="button"
        class="btn-outline theme-primary"
        :disabled="telephonesData.length >= 3"
        @click="addTelephone()"
      >
        <font-awesome-icon class="me-1" :icon="['fas', 'plus']" />Ajouter un numéro
      </button>
    </template>
  </base-card>
</template>
