<script setup>
import { computed, ref, watchEffect } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useRouter } from "vue-router";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useInterventionTraitementStore } from "../../stores/intervention/InterventionTraitement.js";
import { useStatFederalStore } from "../../stores/intervention/StatFederal.js";
import { useTypeInterventionStore } from "../../stores/intervention/TypeIntervention.js";
import { useSubmit } from "../../composables/useSubmit.js";

const router = useRouter();
const sapeurStore = useSapeurStore();
const exerciceComptableStore = useExerciceComptableStore();
const localiteStore = useLocaliteStore();
const interventionStore = useInterventionStore();
const traitementStore = useInterventionTraitementStore();
const statFederalStore = useStatFederalStore();
const typeInterventionStore = useTypeInterventionStore();

await Promise.all([
  sapeurStore.fetchSapeurs(),
  localiteStore.fetchLocalites(),
  statFederalStore.fetchStatFederals(),
  typeInterventionStore.fetchTypeInterventions(),
  traitementStore.fetchTraitements(),
]);

const { id } = defineProps({
  id: {
    type: String,
    required: true,
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const newMode = ref(false);
const form = ref({});

watchEffect(async () => {
  newMode.value = id === "new";
  if (!newMode.value) {
    await interventionStore.fetchIntervention(id);
    form.value = { ...interventionStore.active.data };
    form.value.heure_debut = form.value.heure_debut.slice(0, 5);
    form.value.heure_fin = form.value.heure_fin.slice(0, 5);
  } else {
    form.value = {
      stat_nb: 1,
      exercice_comptable_id: exerciceComptableStore.activeId,
      sauve_animaux: 0,
      sauve_personne: 0,
    };
  }
});

const localites = computed(() => localiteStore.liste);
const typesIntervention = computed(() => typeInterventionStore.liste);
const statsFederales = computed(() => statFederalStore.liste);
const interventionTraitements = computed(() => traitementStore.liste);
const sapeurs = computed(() => sapeurStore.liste);

const activeExerciceComptable = computed(() =>
  exerciceComptableStore.liste.find((e) => e.id === exerciceComptableStore.activeId),
);
const hasEditPermission = useHasPermission(permissions.INTERVENTION.MODIFICATION);
const isValidWgs84 = computed(() => {
  const regex = /^-?\d+\.*\d*,\s*-?\d+\.*\d*$/;
  return regex.test(form.value?.wgs84);
});
const dateDebutMin = computed(() => {
  return activeExerciceComptable.value?.debut;
});
const dateDebutMax = computed(() => {
  return activeExerciceComptable.value?.fin;
});
const dateFinMin = computed(() => {
  return form.value.date_debut || activeExerciceComptable.value?.debut;
});
const dateFinMax = computed(() => {
  return activeExerciceComptable.value?.fin;
});

const save = async () => {
  if (newMode.value) {
    const { ok, data } = await submit(() => interventionStore.createIntervention(form.value));
    if (ok) {
      router.push("/interventions/" + data.id);
    }
  } else {
    await submit(
      () => interventionStore.saveActiveIntervention(form.value),
      "Erreur lors de l'enregistrement",
      "Modifications enregistrées",
    );
  }
};

const degre = [
  { id: 1, type: "Fausse-alarme" },
  { id: 2, type: "Petite" },
  { id: 3, type: "Moyenne" },
  { id: 4, type: "Grande" },
];
</script>

<template>
  <form class="row" @submit.prevent="save">
    <div class="col-12">
      <div class="row mb-2">
        <div class="col-auto me-auto"></div>
        <div class="col-auto">
          <button
            :disabled="isSubmitting"
            v-if="hasEditPermission"
            type="submit"
            class="btn btn-primary"
          >
            Enregistrer
          </button>
        </div>
      </div>
    </div>
    <div class="col-sm-6">
      <base-card title="Informations">
        <template #body>
          <div class="row">
            <div class="col-sm-6 col-xl-6">
              <base-input
                v-model="form.date_debut"
                label="Date de début"
                required
                type="date"
                :readonly="!hasEditPermission"
                :min="dateDebutMin"
                :max="dateDebutMax"
                :error="errors['date_debut']"
                class="mb-3"
              >
                <template #prepend-text>
                  <font-awesome-icon :icon="['far', 'calendar-alt']" />
                </template>
              </base-input>
            </div>
            <div class="col-sm-6 col-xl-6">
              <base-input
                v-model="form.heure_debut"
                label="Heure"
                required
                type="time"
                :readonly="!hasEditPermission"
                :error="errors['heure_debut']"
                class="mb-3"
              >
                <template #prepend-text>
                  <font-awesome-icon :icon="['far', 'clock']" />
                </template>
              </base-input>
            </div>
          </div>
          <div class="row">
            <div class="col-sm-6 col-xl-6">
              <base-input
                v-model="form.date_fin"
                label="Date de fin"
                required
                :min="dateFinMin"
                :max="dateFinMax"
                type="date"
                :readonly="!hasEditPermission"
                :error="errors['date_fin']"
                class="mb-3"
              >
                <template #prepend-text>
                  <font-awesome-icon :icon="['far', 'calendar-alt']" />
                </template>
              </base-input>
            </div>
            <div class="col-sm-6 col-xl-6">
              <base-input
                v-model="form.heure_fin"
                label="Heure"
                required
                type="time"
                :readonly="!hasEditPermission"
                :error="errors['heure_fin']"
                class="mb-3"
              >
                <template #prepend-text>
                  <font-awesome-icon :icon="['far', 'clock']" />
                </template>
              </base-input>
            </div>
          </div>
          <base-input
            v-model="form.objet"
            label="Objet"
            required
            :readonly="!hasEditPermission"
            :error="errors['objet']"
            class="mb-3"
          />

          <base-input
            v-model="form.lieu"
            label="Lieu (Rue, N°)"
            :readonly="!hasEditPermission"
            :error="errors['lieu']"
            class="mb-3"
          />
          <base-select
            v-model="form.localite_id"
            label="Localité"
            :options="localites"
            :disabled="!hasEditPermission"
            required
            :error="errors['localite_id']"
            class="mb-3"
          />
          <base-select
            v-model="form.sapeur_id"
            label="Chef d'intervention"
            :options="sapeurs"
            :disabled="!hasEditPermission"
            display-key="nom_prenom"
            required
            :error="errors['sapeur_id']"
            class="mb-3"
          />
          <base-input
            v-model="form.wgs84"
            label="Coordonées (format wgs84)"
            :readonly="!hasEditPermission"
            :error="errors['wgs84']"
            class="mb-3"
          >
            <template #append>
              <button v-if="!isValidWgs84" class="btn btn-outline-secondary" type="button" disabled>
                GPS
              </button>
              <a
                v-else
                class="btn btn-outline-secondary"
                target="_blank"
                rel="noopener noreferrer"
                :href="'https://www.google.com/maps/place/' + form.wgs84"
                >GPS</a
              >
            </template>
          </base-input>
          <base-checkbox
            v-model="form.rapport_police"
            label="Rapport police"
            :disabled="!hasEditPermission"
            :class="form.rapport_police ? 'mb-1' : 'mb-3'"
          />
          <base-input
            v-if="form.rapport_police"
            v-model="form.agent"
            aria-label="Agent"
            placeholder="Agent"
            :readonly="!hasEditPermission"
            :error="errors['agent']"
            class="mb-3"
          />
        </template>
      </base-card>
    </div>

    <div class="col-sm-6">
      <base-card title="Statistiques">
        <template #body>
          <base-select
            v-model="form.intervention_traitement_id"
            class="mb-3"
            :error="errors['intervention_traitement_id']"
            label="Traitement"
            :required="true"
            :options="interventionTraitements"
            :disabled="!hasEditPermission"
          />
          <div class="row mb-3">
            <div class="col-8">
              <base-select
                v-model="form.type_intervention_id"
                :error="errors['type_intervention_id']"
                label="Type d'intervention"
                :options="typesIntervention"
                :disabled="!hasEditPermission"
                :required="true"
              />
            </div>
            <div class="col-4">
              <base-input v-model="form.stat_nb" type="number" :error="errors['stat_nb']" required>
                <template #label>
                  Nb intervention
                  <font-awesome-icon
                    v-tooltip.bottom="{
                      content:
                        'Permet de créer un unique rapport d\'intervention pour plusieurs interventions,<br /> tout en ayant des statistiques d\'interventions correctes.',
                      html: true,
                    }"
                    class="ms-1"
                    :icon="['far', 'question-circle']"
                  />
                </template>
              </base-input>
            </div>
          </div>
          <base-select
            v-model="form.stat_federal_id"
            class="mb-3"
            :error="errors['stat_federal_id']"
            label="Statistique fédérale"
            :options="statsFederales"
            :disabled="!hasEditPermission"
            :required="true"
          />
          <base-input
            v-model="form.sauve_personne"
            label="Nb de personnes sauvées"
            type="number"
            :readonly="!hasEditPermission"
            min="0"
            :error="errors['sauve_personne']"
            class="mb-3"
          />
          <base-input
            v-model="form.sauve_animaux"
            label="Nb d'animaux sauvés"
            type="number"
            :readonly="!hasEditPermission"
            min="0"
            :error="errors['sauve_animaux']"
            class="mb-3"
          />

          <base-select
            v-model="form.degre"
            class="mb-3"
            :error="errors['degre']"
            label="Traitement"
            display-key="type"
            :required="true"
            :options="degre"
            :disabled="!hasEditPermission"
          />
        </template>
      </base-card>
    </div>

    <div class="col-sm-12 col-xl-12">
      <base-card title="Contact">
        <template #body>
          <div class="row">
            <div class="col-sm-12 col-xl-12">
              <base-textarea
                v-model="form.proprietaire"
                label="Propriétaire"
                :readonly="!hasEditPermission"
                rows="5"
                :error="errors['proprietaire']"
                class="mb-3"
              />
              <base-textarea
                v-model="form.responsable"
                label="Responsable"
                :readonly="!hasEditPermission"
                rows="5"
                :error="errors['responsable']"
                class="mb-3"
              />
            </div>
          </div>
        </template>
      </base-card>
    </div>
  </form>
</template>
