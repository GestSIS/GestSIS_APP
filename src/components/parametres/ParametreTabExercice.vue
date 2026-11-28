<script setup>
import { useExcuseTypeStore } from "../../stores/exercice/ExcuseType.js";
import { useExerciceCategorieStore } from "../../stores/exercice/ExerciceCategorie.js";
import { useExcuseParamStore } from "../../stores/exercice/ExcuseParam.js";

const excuseTypeStore = useExcuseTypeStore();
const exerciceCategorieStore = useExerciceCategorieStore();
const excuseParamStore = useExcuseParamStore();
const loadExcuses = excuseTypeStore.fetchExcuseTypes();
const loadCategories = exerciceCategorieStore.fetchExerciceCategories();
await excuseParamStore.fetchParams();

const links = [
  { texte: "Catégories", to: { name: "param-exercice-categorie" } },
  { texte: "Excuses", to: { name: "param-exercice-excuse" } },
];
</script>

<template>
  <div class="row">
    <div class="sm:col-12 xl:col-3">
      <base-card title="Paramètres exercices">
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
