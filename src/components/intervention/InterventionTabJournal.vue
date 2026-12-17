<script setup>
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useModalStore } from "../../stores/common/Modal.js";
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { computed, ref, watchEffect } from "vue";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { formatTime } from "../../tools/formatters.js";

const sapeurStore = useSapeurStore();
const interventionStore = useInterventionStore();

await sapeurStore.fetchSapeurs();

const { id } = defineProps({
  id: {
    type: String,
    required: true,
  },
});

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await Promise.all([
    interventionStore.fetchIntervention(id),
    interventionStore.fetchInterventionMissions(id),
    interventionStore.fetchInterventionAppels(id),
    interventionStore.fetchInterventionJalons(id),
  ]);
  loading.value = false;
});

const dataInter = computed(() => interventionStore.active.data);
const sapeurs = computed(() => sapeurStore.liste);
const missions = computed(() =>
  interventionStore.active.missions.map((m) => ({
    ...m,
    sapeur: m.sapeur || sapeurStore.liste.find((s) => s.id == m.sapeur_id)?.nom_prenom,
  })),
);
const appels = computed(() => interventionStore.active.appels);
const jalons = computed(() =>
  interventionStore.active.jalons.map((j) => ({
    ...j,
    sapeur: j.sapeur || sapeurStore.liste.find((s) => s.id == j.sapeur_id)?.nom_prenom,
  })),
);
// TODO: Check si intervention pas déjà imputé
const hasEditPermission = useHasPermission(permissions.INTERVENTION.MODIFICATION);

const events = computed(() => {
  const events = [];
  const missionAction = hasEditPermission.value ? editMission : () => {};
  const appelAction = hasEditPermission.value ? editAppel : () => {};
  const jalonAction = hasEditPermission.value ? editJalon : () => {};
  missions.value.forEach((m) => {
    events.push({
      id: m.id,
      date: m.debut,
      title: "Début " + m.titre,
      description: m.resume,
      responsable: m.sapeur,
      type: "mission",
      badgeClass: m.fin ? "bg-success" : "bg-warning",
      action: missionAction,
    });

    if (m.fin) {
      events.push({
        id: m.id,
        date: m.fin,
        title: "Fin " + m.titre,
        description: m.resume,
        type: "mission",
        badgeClass: "bg-success",
        action: missionAction,
      });
    }

    return events;
  });

  const eventsAppels = appels.value.map((a) => ({
    id: a.id,
    date: a.date,
    title: a.nom,
    description: a.commentaire,
    type: "appel",
    badgeClass: "bg-primary",
    action: appelAction,
  }));

  const eventsJalons = jalons.value.map((j) => ({
    id: j.id,
    date: j.date_time,
    title: j.titre,
    description: j.description,
    responsable: j.sapeur,
    type: "jalon",
    badgeClass: "bg-info",
    action: jalonAction,
  }));

  const chefIntervention = dataInter.value.sapeur_id
    ? sapeurs.value.find((s) => s.id == dataInter.value.sapeur_id)
    : null;
  const endDate = dataInter.value.date_fin + " " + dataInter.value.heure_fin;
  const startDate = dataInter.value.date_debut + " " + dataInter.value.heure_debut;

  const startEvent = {
    date: startDate,
    title: "Debut de l'intervention",
    description: chefIntervention ? "Chef d'intervention : " + chefIntervention?.nom_prenom : "",
    type: "start",
    action: () => {},
  };

  const duree = Math.abs(new Date(endDate) - new Date(startDate)) / 6e4;
  const heures = Math.floor(duree / 60);
  const minutes = Math.floor(duree % 60);
  let dureeFormatee = "";
  if (heures && minutes) {
    dureeFormatee = heures + "h" + minutes;
  } else if (heures) {
    dureeFormatee = heures + " heure" + (heures > 1 ? "s" : "");
  } else {
    dureeFormatee = minutes + " minute" + (minutes > 1 ? "s" : "");
  }
  const endEvent = {
    date: endDate,
    title: "Fin de l'intervention",
    description: "Durée : " + dureeFormatee,
    type: "end",
    action: () => {},
  };

  return [
    startEvent,
    ...[...events, ...eventsAppels, ...eventsJalons].sort(
      (e1, e2) => new Date(e1.date) - new Date(e2.date),
    ),
    endEvent,
  ];
});

const { confirm, showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();

const supprimerAppel = async (id) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cet appel ?",
      "Attention, la suppression d'un appel est irréversible ! Toutes les données de cet appel seront perdues !",
    )
  ) {
    await submit(
      () => interventionStore.removeInterventionAppel(id),
      "Erreur lors de la suppression de l'appel.",
      "Appel supprimé.",
    );
  }
};

const newAppel = () => {
  const newAppel = {
    id: null,
    numero: "",
    date: null,
    nom: "",
    commentaire: "",
  };

  const min = dataInter.value.date_debut + " " + dataInter.value.heure_debut;
  const max = dataInter.value.date_fin + " " + dataInter.value.heure_fin;

  showModal({
    component: "ModalAppel",
    data: { appel: newAppel, min, max },
  });
};
const editAppel = (id) => {
  const cloneAppel = {};
  Object.assign(
    cloneAppel,
    appels.value.find((a) => a.id == id),
  );

  const min = dataInter.value.date_debut + " " + dataInter.value.heure_debut;
  const max = dataInter.value.date_fin + " " + dataInter.value.heure_fin;

  showModal({
    component: "ModalAppel",
    data: { appel: cloneAppel, min, max },
  });
};

const supprimerJalon = async (id) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer ce jalon ?",
      "Attention, la suppression d'un jalon est irréversible ! Toutes les données de ce jalon seront perdues !",
    )
  ) {
    await submit(
      () => interventionStore.removeInterventionJalon(id),
      "Erreur lors de la suppression du jalon.",
      "Jalon supprimé.",
    );
  }
};

const newJalon = () => {
  const newJalon = {
    id: null,
    titre: "",
    date_time: null,
    description: "",
    sapeur_id: null,
    sapeur: null,
  };

  const min = dataInter.value.date_debut + " " + dataInter.value.heure_debut;
  const max = dataInter.value.date_fin + " " + dataInter.value.heure_fin;

  showModal({
    component: "ModalJalon",
    data: { jalon: newJalon, min, max },
  });
};
const editJalon = (id) => {
  const cloneJalon = {};
  Object.assign(
    cloneJalon,
    jalons.value.find((j) => j.id == id),
  );

  const min = dataInter.value.date_debut + " " + dataInter.value.heure_debut;
  const max = dataInter.value.date_fin + " " + dataInter.value.heure_fin;

  showModal({
    component: "ModalJalon",
    data: { jalon: cloneJalon, min, max },
  });
};

const supprimerMission = async (id) => {
  if (
    await confirm(
      "Voulez-vous vraiment supprimer cette mission ?",
      "Attention, la suppression d'un mission est irréversible ! Toutes les données de cette mission seront perdues !",
    )
  ) {
    await submit(
      () => interventionStore.removeInterventionMission(id),
      "Erreur lors de la suppression de la mission.",
      "Mission supprimée.",
    );
  }
};

const newMission = () => {
  const newMission = {
    id: null,
    titre: "",
    debut: null,
    fin: null,
    sapeur_id: null,
    resume: "",
  };
  const min = dataInter.value.date_debut + " " + dataInter.value.heure_debut;
  const max = dataInter.value.date_fin + " " + dataInter.value.heure_fin;

  showModal({
    component: "ModalInterventionMission",
    data: { mission: newMission, min, max },
  });
};
const editMission = (id) => {
  const cloneMission = {};
  Object.assign(
    cloneMission,
    missions.value.find((m) => m.id == id),
  );

  const min = dataInter.value.date_debut + " " + dataInter.value.heure_debut;
  const max = dataInter.value.date_fin + " " + dataInter.value.heure_fin;

  showModal({
    component: "ModalInterventionMission",
    data: {
      mission: cloneMission,
      min,
      max,
    },
  });
};
const icon = (type) => {
  const icons = {
    appel: ["fas", "phone"],
    mission: ["fas", "child"],
    jalon: ["fas", "flag"],
    start: ["fas", "play"],
    end: ["fas", "stop"],
  };
  return icons[type];
};

const fieldsMissions = [
  { title: "Date", type: "time", key: "debut" },
  { title: "Titre", key: "titre" },
  { title: "Sapeur", key: "sapeur" },
  { title: "Quittance", type: "time", key: "fin" },
  { title: "Résumé", key: "resume" },
  { title: "Actions", slot: "actions" },
];
const fieldsAppels = [
  { title: "Date", type: "time", key: "date" },
  { title: "Numéro", key: "numero" },
  { title: "Nom", key: "nom" },
  { title: "Commentaire", key: "commentaire" },
  { title: "Actions", slot: "actions" },
];
const fieldsJalons = [
  { title: "Date", type: "time", key: "date_time" },
  { title: "Titre", key: "titre" },
  { title: "Description", key: "description" },
  { title: "Responsable", key: "sapeur" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <div class="container-fluid">
    <div class="row">
      <div class="col-sm-12 col-md-4 col-xl-4">
        <base-timeline>
          <base-timeline-item
            v-for="e in events"
            :key="e.i"
            :title="e.title"
            :date="formatTime(e.date)"
            :icon="icon(e.type)"
            :badge-class="e.badgeClass"
            @click="e.action(e.id)"
          >
            <p v-if="e.responsable" class="mb-0">{{ e.responsable }}</p>
            <p v-if="e.description" class="mb-0">{{ e.description }}</p>
          </base-timeline-item>
        </base-timeline>
      </div>
      <div class="col-sm-12 col-md-8 col-xl-8">
        <base-card title="Appels">
          <template #header>
            <button
              v-if="hasEditPermission"
              type="button"
              class="btn btn-primary"
              @click="newAppel"
            >
              Ajouter un appel
            </button>
          </template>
          <template #body-table>
            <base-table
              :data="appels"
              :fields="fieldsAppels"
              :selectable="true"
              no-data="Aucune appel"
            >
              <template #actions="{ rowData }">
                <div class="d-flex justify-content-center">
                  <button
                    aria-label="Modifier"
                    type="button"
                    class="btn btn-outline-primary border-0"
                    @click="editAppel(rowData.id)"
                  >
                    <font-awesome-icon :icon="['far', 'edit']" />
                  </button>
                  <button
                    aria-label="Supprimer"
                    :disabled="isSubmitting"
                    type="button"
                    class="btn btn-outline-danger border-0"
                    @click="supprimerAppel(rowData.id)"
                  >
                    <font-awesome-icon :icon="['far', 'trash-alt']" />
                  </button>
                </div>
              </template>
            </base-table>
          </template>
        </base-card>

        <base-card title="Missions">
          <template #header>
            <button
              v-if="hasEditPermission"
              type="button"
              class="btn btn-primary"
              @click="newMission"
            >
              Ajouter une mission
            </button>
          </template>
          <template #body-table>
            <base-table
              :data="missions"
              :fields="fieldsMissions"
              :selectable="true"
              no-data="Aucune mission"
            >
              <template #actions="{ rowData }">
                <div class="d-flex justify-content-center">
                  <button
                    aria-label="Modifier"
                    type="button"
                    class="btn btn-outline-primary border-0"
                    @click="editMission(rowData.id)"
                  >
                    <font-awesome-icon :icon="['far', 'edit']" />
                  </button>
                  <button
                    aria-label="Supprimer"
                    :disabled="isSubmitting"
                    type="button"
                    class="btn btn-outline-danger border-0"
                    @click="supprimerMission(rowData.id)"
                  >
                    <font-awesome-icon :icon="['far', 'trash-alt']" />
                  </button>
                </div>
              </template>
            </base-table>
          </template>
        </base-card>

        <base-card title="Jalons">
          <template #header>
            <button
              v-if="hasEditPermission"
              type="button"
              class="btn btn-primary"
              @click="newJalon"
            >
              Ajouter un jalon
            </button>
          </template>
          <template #body-table>
            <base-table
              :data="jalons"
              :fields="fieldsJalons"
              :selectable="true"
              no-data="Aucun jalon"
            >
              <template #actions="{ rowData }">
                <div class="d-flex justify-content-center">
                  <button
                    aria-label="Modifier"
                    type="button"
                    class="btn btn-outline-primary border-0"
                    @click="editJalon(rowData.id)"
                  >
                    <font-awesome-icon :icon="['far', 'edit']" />
                  </button>
                  <button
                    aria-label="Supprimer"
                    :disabled="isSubmitting"
                    type="button"
                    class="btn btn-outline-danger border-0"
                    @click="supprimerJalon(rowData.id)"
                  >
                    <font-awesome-icon :icon="['far', 'trash-alt']" />
                  </button>
                </div>
              </template>
            </base-table>
          </template>
        </base-card>
      </div>
    </div>
  </div>
</template>
