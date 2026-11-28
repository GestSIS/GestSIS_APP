<script setup>
import { ref } from "vue";
import { useAbsenceParamStore } from "../../stores/absence/AbsenceParam.js";
import ParametreAbsence from "./ParametreAbsence.vue";

const absenceParamStore = useAbsenceParamStore();
await absenceParamStore.fetchParams();

const tab = ref("absence");

const links = [{ texte: "Général", value: "absence" }];
</script>

<template>
  <div class="row">
    <div class="sm:col-12 xl:col-3">
      <base-card title="Paramètres Absences">
        <template #default>
          <base-navigation-list v-model="tab" :links="links" />
        </template>
      </base-card>
    </div>
    <div class="sm:col-12 xl:col-9">
      <parametre-absence v-if="tab === 'absence'" />
    </div>
  </div>
</template>
