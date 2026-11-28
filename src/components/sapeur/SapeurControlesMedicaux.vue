<script setup>
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useMedecinStore } from "../../stores/controleMedical/Medecin.js";
import { useControleMedicalTypeStore } from "../../stores/controleMedical/ControleMedicalType.js";
import ControlesMedicauxService from "/src/services/ControlesMedicauxService.js";
import { computed, ref, watchEffect } from "vue";
import { useDownload } from "../../composables/useDownload.js";

const { download } = useDownload();

const sapeurStore = useSapeurStore();
const medecinStore = useMedecinStore();
const controleMedicalTypeStore = useControleMedicalTypeStore();
const loading = ref(true);

watchEffect(async () => {
  loading.value = true;
  await sapeurStore.fetchSapeurControlesMedicaux(sapeurStore.active.id);
  loading.value = false;
});

await Promise.all([medecinStore.fetchMedecins(), controleMedicalTypeStore.fetchTypes()]);

const controles = computed(() =>
  sapeurStore.active.controles.map((c) => ({
    ...c,
    controle_medical_type: controleMedicalTypeStore.liste.find(
      (l) => l.id == c.controle_medical_type_id,
    )?.designation,
    medecin: medecinStore.liste.find((l) => l.id == c.medecin_id)?.designation,
  })),
);

const downloadJustificatif = ({ id, filename }) =>
  download(
    () => ControlesMedicauxService.downloadJustificatif(id, filename),
    "Erreur lors du téléchargement du justificatif.",
  );

const fields = [
  { title: "Type", key: "controle_medical_type" },
  { title: "Médecin", key: "medecin" },
  { title: "Consultation", key: "consultation", type: Date },
  { title: "Validité", key: "validite", type: Date },
  { title: "Désignation", key: "designation" },
  { title: "Accepté", key: "accepter", type: Boolean },
  // { title: 'En cours', key: 'en_cours', type: Boolean },
  // TODO: mise en place du système en_cours pour les contrôles médicaux
  { title: "Doc", slot: "doc" },
];
</script>

<template>
  <base-card title="Contrôles médicaux">
    <template #body-table>
      <form role="form">
        <base-table
          :loading="loading"
          :fields="fields"
          :data="controles"
          no-data="Aucun contrôle médical"
        >
          <template #doc="{ rowData }">
            <button
              v-if="rowData.filename"
              aria-label="Télécharger le justificatif"
              class="btn-sm btn"
              @click="downloadJustificatif(rowData)"
            >
              <font-awesome-icon :icon="['far', 'file-pdf']" />
            </button>
          </template>
        </base-table>
      </form>
    </template>
  </base-card>
</template>
