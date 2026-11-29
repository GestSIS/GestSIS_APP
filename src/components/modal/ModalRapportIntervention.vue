<script setup>
import { reactive, ref } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import permissions from "/src/composables/permissions.js";
import InterventionService from "/src/services/InterventionService.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { exportFileName } from "../../tools/index.js";
import { useDownload } from "../../composables/useDownload.js";
import { INTERVENTION_STATUT } from "../../tools/intervention.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const errors = ref({});
const form = reactive({
  infoGeneral: true,
  description: true,
  groupes: true,
  presences: true,
  presencesResume: true,
  vehicules: true,
  materiel: true,
  absents: true,
  statut: true,
  missions: true,
  appels: true,
  jalons: true,
  montants: false,
});

const hasComptabilitePermission = useHasPermission(permissions.COMPTABILITE.LECTURE);

const { closeModal } = useModalStore();
const { download } = useDownload();

const generer = () => {
  download(
    () =>
      InterventionService.downloadRapport(
        data.interventionId,
        form,
        exportFileName(["rapport-intervention", data.date?.slice(0, 10)], "pdf"),
      ),
    "Erreur lors de la génération du rapport d'intervention",
  );
};
</script>

<template>
  <form @submit.prevent="generer">
    <div class="modal-header">
      <h5 class="modal-title">Rapport d'intervention - Configuration</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-checkbox v-model="form.infoGeneral" label="Informations générales" />
      <base-checkbox v-model="form.description" label="Description de l'intervention" />
      <base-checkbox v-model="form.groupes" label="Groupes alarmés" />
      <base-checkbox v-model="form.presences" label="Détails des présences des sapeurs" />
      <base-checkbox
        v-model="form.presencesResume"
        label="Résumé simplifié des présences des sapeurs"
        :disabled="form.presences"
      />
      <base-checkbox v-model="form.vehicules" label="Véhicules mobilisé" />
      <base-checkbox v-model="form.materiel" label="Matériel utilisé" />
      <base-checkbox v-model="form.absents" label="Sapeurs non-présent" />
      <base-checkbox v-model="form.statut" label="Indication du traitement du rapport" />
      <base-checkbox v-model="form.missions" label="Missions de l'intervention" />
      <base-checkbox v-model="form.appels" label="Appels durant l'intervention" />
      <base-checkbox v-model="form.jalons" label="Jalons de l'intervention" />
      <base-checkbox
        v-if="hasComptabilitePermission && data.statut >= INTERVENTION_STATUT.IMPUTEE"
        v-model="form.montants"
        label="Informations financières (montant)"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button type="submit" class="btn btn-primary">Générer</button>
    </div>
  </form>
</template>
