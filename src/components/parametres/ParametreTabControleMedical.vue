<script setup>
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useMedecinStore } from "../../stores/controleMedical/Medecin.js";
import { useControleMedicalTypeStore } from "../../stores/controleMedical/ControleMedicalType.js";

const localiteStore = useLocaliteStore();
const medecinStore = useMedecinStore();
const controleMedicalTypeStore = useControleMedicalTypeStore();
const loadMedecin = medecinStore.fetchMedecins();
const loadType = controleMedicalTypeStore.fetchTypes();
const loadLocalite = localiteStore.fetchLocalites();

await Promise.all([loadMedecin, loadType, loadLocalite]);

const links = [
  { texte: "Médecins", to: { name: "param-controle-medical-medecin" } },
  { texte: "Contrôles médicaux types", to: { name: "param-controle-medical-type" } },
];
</script>

<template>
  <div class="row">
    <div class="sm:col-12 xl:col-3">
      <base-card title="Paramètres contrôles médicaux">
        <template #default>
          <base-navigation-list :links="links" />
        </template>
      </base-card>
    </div>
    <div class="sm:col-12 xl:col-9">
      <router-view />
    </div>
  </div>
</template>
