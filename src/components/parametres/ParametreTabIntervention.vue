<script setup>
import { useVehiculeStore } from "../../stores/intervention/Vehicule.js";
import { useMaterielStore } from "../../stores/intervention/Materiel.js";
import { useMissionStore } from "../../stores/intervention/Mission.js";
import { useStatFederalStore } from "../../stores/intervention/StatFederal.js";
import { useStatInterventionStore } from "../../stores/intervention/StatIntervention.js";
import { useTypeInterventionStore } from "../../stores/intervention/TypeIntervention.js";
import { useInterventionTraitementStore } from "../../stores/intervention/InterventionTraitement.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useTelephoneStore } from "../../stores/sapeur/Telephone.js";

const vehiculeStore = useVehiculeStore();
const materielStore = useMaterielStore();
const missionStore = useMissionStore();
const statFederalStore = useStatFederalStore();
const statInterventionStore = useStatInterventionStore();
const typeInterventionStore = useTypeInterventionStore();
const traitementStore = useInterventionTraitementStore();
const uniteStore = useUniteStore();
const telephoneStore = useTelephoneStore();

const loadVehicule = vehiculeStore.fetchVehicules();
const loadMateriel = materielStore.fetchMateriels();
const loadMission = missionStore.fetchMissions();
const loadAppel = telephoneStore.fetchTelephones();
const loadStatFederal = statFederalStore.fetchStatFederals();
const loadStatIntervention = statInterventionStore.fetchStatInterventions();
const loadTypeIntervention = typeInterventionStore.fetchTypeInterventions();
const loadTraitement = traitementStore.fetchTraitements();
const loadUnite = uniteStore.fetchUnites();

await Promise.all([
  loadVehicule,
  loadMateriel,
  loadMission,
  loadAppel,
  loadStatFederal,
  loadStatIntervention,
  loadTypeIntervention,
  loadTraitement,
  loadUnite,
]);

const links = [
  { texte: "Véhicules", to: { name: "param-intervention-vehicule" } },
  { texte: "Matériel", to: { name: "param-intervention-materiel" } },
  { texte: "Missions", to: { name: "param-intervention-mission" } },
  { texte: "Téléphones", to: { name: "param-intervention-telephone" } },
  { texte: "Traitement", to: { name: "param-intervention-traitement" } },
  { texte: "Type d'intervention", to: { name: "param-intervention-type" } },
  { texte: "Statistique fédérale", to: { name: "param-intervention-stat" } },
];
</script>

<template>
  <div class="row">
    <div class="sm:col-12 xl:col-3">
      <base-card title="Paramètres interventions">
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
