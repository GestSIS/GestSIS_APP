<script setup>
import { computed } from "vue";
import permissions from "../../composables/permissions.js";
import { useDownload } from "../../composables/useDownload.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import StatistiqueService from "../../services/StatistiqueService.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { exportFileName } from "../../tools/index.js";

const exerciceComptableStore = useExerciceComptableStore();
const { download } = useDownload();

const exercice = computed(() =>
  exerciceComptableStore.liste.find((e) => e.id === exerciceComptableStore.activeId),
);
const hasSapeurPermission = useHasPermission(permissions.SAPEUR.LECTURE);
const hasInterventionPermission = useHasPermission(permissions.INTERVENTION.LECTURE);

const downloadFormulaireEca = () =>
  download(
    () =>
      StatistiqueService.downloadFormulaireEca(
        exercice.value.id,
        exportFileName(["formulaire-eca", exercice.value.annee], "pdf"),
      ),
    "Une erreur a eu lieu durant la génération du formulaire ECA",
  );
</script>

<template>
  <div class="row">
    <div v-if="exercice && hasSapeurPermission && hasInterventionPermission" class="col-md-3">
      <base-card title="Export" body-class="d-grid gap-2">
        <template #body>
          <button type="button" class="btn btn-outline-primary" @click="downloadFormulaireEca">
            <font-awesome-icon :icon="['far', 'file-pdf']" /> Formulaire ECA
          </button>
        </template>
      </base-card>
    </div>
  </div>
  <div class="row">
    <div class="col-md-12">
      <base-card title="Tableau de bord">
        <template #body>
          <h3>Fonctionalités actuelles</h3>
          <h4>Sapeurs</h4>
          <ul>
            <li>Nb sapeurs</li>
            <li>Stats civilité, fonctions, grades, permis</li>
          </ul>
          <h4>Exercices</h4>
          <ul>
            <li>Stat générale par catégorie</li>
            <li>Présences et absences par sapeur</li>
          </ul>
          <h4>Intervention</h4>
          <ul>
            <li>Stat général pour traitement, type d'intervention et statistique fédérale</li>
            <li>Nb heures par type intervention</li>
            <li>Véhicules &amp; Matériel</li>
          </ul>
          <h4>Comptabilité</h4>
          <ul>
            <li>Stat catégorie/module comptable, compte</li>
          </ul>
          <!--
          <h3>TODO: Second temps</h3>
          <h4>Matériel</h4>
          <ul>
            <li>Longeur tuyau</li>
          </ul>
          <h4>Exercices</h4>
          <ul>
            <li>Nb heure par sapeur</li>
          </ul>
          <h4>Intervention</h4>
          <ul>
            <li>Statistiques de présences sur intervention</li>
          </ul>
          -->
        </template>
      </base-card>
    </div>
  </div>
</template>
