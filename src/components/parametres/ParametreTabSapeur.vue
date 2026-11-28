<script setup>
import { useCoursStore } from "../../stores/sapeur/Cours.js";
import { useFonctionStore } from "../../stores/sapeur/Fonction.js";
import { useGradeStore } from "../../stores/sapeur/Grade.js";

const coursStore = useCoursStore();
const fonctionStore = useFonctionStore();
const gradeStore = useGradeStore();

const loadFonction = fonctionStore.fetchFonctions();
const loadCours = coursStore.fetchCours();
const loadGrade = gradeStore.fetchGrades();

await Promise.all([loadFonction, loadCours, loadGrade]);

const links = [
  { texte: "Cours", to: { name: "param-sapeur-cours" } },
  { texte: "Fonctions", to: { name: "param-sapeur-fonction" } },
  { texte: "Grades", to: { name: "param-sapeur-grade" } },
];
</script>

<template>
  <div class="row">
    <div class="sm:col-12 xl:col-3">
      <base-card title="Paramètres sapeurs">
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
