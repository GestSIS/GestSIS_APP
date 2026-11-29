<script setup>
import { computed } from "vue";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useBaseDataStore } from "../../stores/common/BaseData.js";
import { STATUT } from "../../tools/sapeur.js";

const model = defineModel();

const localiteStore = useLocaliteStore();
const baseDataStore = useBaseDataStore();
const localites = computed(() => localiteStore.liste);
const civilites = computed(() => baseDataStore.civilites);
</script>

<template>
  <base-card title="Données personnelles">
    <template #body>
      <base-select
        v-model="model.civilite_id"
        class="mb-3"
        label="Civilité"
        disabled
        :options="civilites"
      />
      <base-input v-model="model.nom" label="Nom" readonly disabled class="mb-3" />
      <base-input v-model="model.prenom" label="Prénom" readonly disabled class="mb-3" />
      <div class="row mb-3">
        <div class="col-8">
          <base-input v-model="model.rue" label="Rue" disabled />
        </div>
        <div class="col-4">
          <base-input v-model="model.no_rue" label="N°" disabled />
        </div>
      </div>
      <base-select
        v-model="model.localite_id"
        class="mb-3"
        label="Localité"
        :required="true"
        disabled
        :options="localites"
      />
      <div class="row">
        <div class="col-6">
          <base-input v-model="model.no_avs" label="N° AVS" disabled class="mb-3" />
        </div>
        <div class="mb-3 col-6">
          <label for="m-sap-cotisation_avs">Cotisation AVS</label>
          <font-awesome-icon
            v-tooltip.bottom="
              'A cocher si le sapeur veut côtiser à l\'avs dès le premier Franc au lieu de la franchise défini dans la loi.'
            "
            class="ms-1"
            :icon="['far', 'question-circle']"
          />
          <div class="col-6">
            <base-checkbox
              v-model="model.cotisation_avs"
              id="m-sap-cotisation_avs"
              disabled
              class="text-center"
            />
          </div>
        </div>
      </div>
      <base-input v-model="model.email" label="Email" type="email" disabled class="mb-3">
        <template #prepend-text>
          <font-awesome-icon icon="envelope" />
        </template>
      </base-input>
      <div v-if="model.statut_sapeur !== STATUT.JAMAIS" class="row mb-3">
        <div class="col-6">
          <base-input
            v-model="model.date_naissance"
            label="Date de naissance"
            type="date"
            readonly
            disabled
          >
            <template #prepend-text>
              <font-awesome-icon :icon="['far', 'calendar-alt']" />
            </template>
          </base-input>
        </div>
        <div class="col-6">
          <base-input v-model="model.suffixe" disabled>
            <template #label>
              Suffixe
              <font-awesome-icon
                v-tooltip.bottom="
                  'Permet de différencier deux personnes ayant le même nom et prénom.'
                "
                class="ms-1"
                :icon="['far', 'question-circle']"
              />
            </template>
          </base-input>
        </div>
      </div>
      <base-textarea
        v-model="model.remarque"
        label="Remarques"
        readonly
        disabled
        rows="3"
        class="mb-3"
      />
    </template>
  </base-card>
</template>
