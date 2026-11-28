<script setup>
import { computed, ref } from "vue";
import { watchEffect } from "vue";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useStatistiqueStore } from "../../stores/statistique/Statistique.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";

const sapeurStore = useSapeurStore();
const localiteStore = useLocaliteStore();
const exerciceComptableStore = useExerciceComptableStore();
const statistiqueStore = useStatistiqueStore();

localiteStore.fetchLocalites();
sapeurStore.fetchSapeurs();
await exerciceComptableStore.fetchExercicesComptables();

watchEffect(() =>
  statistiqueStore.fetchStatistiquePresenceIntervention(exerciceComptableStore.activeId),
);
const allSapeurs = ref(false);
const fields = [
  { title: "Sapeur", key: "nom_prenom" },
  { title: "Nombre", key: "nb" },
  { title: "Durée [h]", key: "duree" },
];

const sapeurs = computed(() => sapeurStore.liste);
const presences = computed(() =>
  statistiqueStore.presencesIntervention.map((p) => ({
    ...p,
    duree: (new Date(p.fin).getTime() - new Date(p.debut).getTime()) / (1000 * 60 * 60),
  })),
);
const computedData = computed(() => {
  const reducedPresences = presences.value.reduce((acc, val) => {
    const { nb, duree } = acc[val.sapeur_id] ?? { nb: 0, duree: 0 };
    acc[val.sapeur_id] = { nb: nb + 1, duree: duree + val.duree };
    return acc;
  }, {});

  return sapeurs.value
    .map((s) => ({
      ...s,
      ...(reducedPresences[s.id] ?? { duree: 0, nb: 0 }),
    }))
    .filter((s) => allSapeurs.value || s.duree !== 0);
});
</script>

<template>
  <div class="row">
    <div class="col-12 xl:col-6">
      <base-card title="Filtres" body-class="p-3 pb-0">
        <template #body>
          <form>
            <div class="form-field mb-3">
              <div class="switch">
                <input
                  role="switch"
                  switch
                  id="switch-fonction"
                  v-model="allSapeurs"
                  type="checkbox"
                />
              </div>
              <label for="switch-fonction">Afficher les sapeurs sans interventions</label>
            </div>
          </form>
        </template>
      </base-card>
    </div>
    <div class="col-12">
      <base-card title="Présences aux interventions">
        <template #body-table>
          <base-table
            ref="table"
            :fields="fields"
            :data="computedData"
            :selectable="true"
            no-data="Aucune intervention"
          />
        </template>
      </base-card>
    </div>
  </div>
</template>
