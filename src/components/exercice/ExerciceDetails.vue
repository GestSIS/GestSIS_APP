<script setup>
import { onMounted, ref } from "vue";
import ExerciceService from "/src/services/ExerciceService.js";

const { rowData } = defineProps({
  rowData: {
    type: Object,
    required: true,
  },
  options: {
    type: Object,
    default: () => ({}),
  },
});

const convoque = ref(0);
const present = ref(0);
const absent = ref(0);
const remplace = ref(0);
const excuse = ref(0);
const amende = ref(0);

onMounted(() =>
  ExerciceService.getSapeurs(rowData.id).then((data) => {
    convoque.value = data.filter((s) => s.convoque).length;
    present.value = data.filter((s) => s.present).length;
    absent.value = data.filter((s) => s.absent).length;
    remplace.value = data.filter((s) => s.remplace).length;
    excuse.value = data.filter((s) => s.excuse_type_id).length;
    amende.value = data.filter((s) => s.amende).length;
  }),
);
</script>

<template>
  <div class="p-3 d-flex">
    <div class="me-5">
      Convoqué
      <span class="badge" :class="{ 'theme-primary': convoque, 'theme-secondary': !convoque }">{{
        convoque
      }}</span>
    </div>
    <div class="me-5">
      Présent
      <span class="badge" :class="{ 'theme-success': present, 'theme-secondary': !present }">{{
        present
      }}</span>
    </div>
    <div class="me-5">
      Remplacé
      <span class="badge" :class="{ 'theme-success': remplace, 'theme-secondary': !remplace }">{{
        remplace
      }}</span>
    </div>
    <div class="me-5">
      Absent
      <span class="badge" :class="{ 'theme-warning': absent, 'theme-secondary': !absent }">{{
        absent
      }}</span>
    </div>
    <div class="me-5">
      Excusé
      <span class="badge" :class="{ 'theme-warning': excuse, 'theme-secondary': !excuse }">{{
        excuse
      }}</span>
    </div>
    <div class="me-5">
      Amende
      <span class="badge" :class="{ 'theme-danger': amende, 'theme-secondary': !amende }">{{
        amende
      }}</span>
    </div>
  </div>
</template>
