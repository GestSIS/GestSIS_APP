<script setup>
import { computed, ref, watchEffect } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { usePhaseTypeStore } from "../../stores/intervention/PhaseType.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { id } = defineProps({
  id: {
    type: String,
    required: true,
  },
});

const interventionStore = useInterventionStore();
const phaseTypeStore = usePhaseTypeStore();

phaseTypeStore.fetchPhaseTypes();

const loading = ref(false);
watchEffect(async () => {
  loading.value = true;
  interventionStore.fetchIntervention(id);
  interventionStore.fetchInterventionPhases(id);
  loading.value = false;
});

const interData = computed(() => interventionStore.active.data);
const phases = computed(() =>
  interventionStore.active.phases.map((p) => {
    const designation =
      phaseTypeStore.liste.find((phase) => phase.id == p.phase_type_id)?.designation ?? "";
    return {
      ...p,
      date_heure:
        p?.debut === null
          ? `${interventionStore.active.data?.date_debut} ${interventionStore.active.data?.heure_debut}`
          : p?.debut.slice(0, 16),
      designation: designation.charAt(0).toUpperCase() + designation.slice(1),
    };
  }),
);
// TODO: Check si intervention pas déjà imputé
const hasEditPermission = useHasPermission(permissions.INTERVENTION.MODIFICATION);

const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const newPhase = () =>
  showModal({
    component: "ModalPhase",
    data: {
      min: interData.value.date_debut + " " + interData.value.heure_debut,
      max: interData.value.date_fin + " " + interData.value.heure_fin,
    },
  });

const editPhase = (phase) =>
  showModal({
    component: "ModalPhase",
    data: {
      ...phase,
      min: interData.value.date_debut + " " + interData.value.heure_debut,
      max: interData.value.date_fin + " " + interData.value.heure_fin,
    },
  });

const removePhase = async (id) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cette phase ?",
      "Attention, la suppression d'une phase est irréversible ! Toutes les données de cette phase seront perdues !",
    )
  ) {
    await submit(
      () => interventionStore.removePhase(id),
      "Erreur lors de la suppression de la phase.",
      "Phase supprimée.",
    );
  }
};

const fields = [
  { title: "Début", key: "date_heure", type: "datetime" },
  { title: "Type", key: "designation" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <div class="col-xs-12 col-md-6">
    <base-card title="Phases de l'intervention">
      <template #header>
        <button v-if="hasEditPermission" type="button" class="btn btn-primary" @click="newPhase">
          Nouvelle phase
        </button>
      </template>
      <template #body-table>
        <base-table
          :fields="fields"
          :data="phases"
          :selectable="true"
          no-data="Erreur, une phase est nécessaire pour chaque intervention, veuillez contacter l'administrateur du système."
        >
          <template #actions="{ rowData }">
            <button
              v-if="rowData.debut !== null && hasEditPermission"
              aria-label="Modifier"
              type="button"
              class="btn btn-outline-primary border-0 ms-2"
              @click="editPhase(rowData)"
            >
              <font-awesome-icon :icon="['far', 'edit']" />
            </button>
            <button
              aria-label="Supprimer"
              :disabled="isSubmitting"
              v-if="rowData.debut !== null && hasEditPermission"
              type="button"
              class="btn btn-outline-danger border-0"
              @click="removePhase(rowData.id)"
            >
              <font-awesome-icon :icon="['far', 'trash-alt']" />
            </button>
          </template>
        </base-table>
      </template>
    </base-card>
  </div>
</template>
