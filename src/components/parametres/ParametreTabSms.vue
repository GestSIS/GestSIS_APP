<script setup>
import { ref } from "vue";
import { useAspsmsParamStore } from "../../stores/sms/AspsmsParam.js";
import ParametreAspsms from "./ParametreAspsms.vue";

const aspsmsParamStore = useAspsmsParamStore();
await aspsmsParamStore.fetchParams();

const tab = ref("aspsms");

const links = [{ texte: "ASPSMS", value: "aspsms" }];
</script>

<template>
  <div class="row">
    <div class="sm:col-12 xl:col-3">
      <base-card title="Paramètres SMS">
        <template #default>
          <base-navigation-list v-model="tab" :links="links" />
        </template>
      </base-card>
    </div>
    <div class="sm:col-12 xl:col-9">
      <parametre-aspsms v-if="tab === 'aspsms'" />
    </div>
  </div>
</template>
