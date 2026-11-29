<script setup>
import { computed, ref, watchEffect } from "vue";
import { useRouter } from "vue-router";
import { useExerciceStore } from "../../stores/exercice/Exercice.js";
import { useExerciceCategorieStore } from "../../stores/exercice/ExerciceCategorie.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import permissions from "/src/composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { id } = defineProps({
  id: {
    type: String,
    default: "new",
  },
});

const sapeurStore = useSapeurStore();
const localiteStore = useLocaliteStore();
const exerciceStore = useExerciceStore();
const exerciceCategorieStore = useExerciceCategorieStore();
const exerciceComptableStore = useExerciceComptableStore();

sapeurStore.fetchSapeurs();
localiteStore.fetchLocalites();
exerciceCategorieStore.fetchExerciceCategories();
exerciceComptableStore.fetchExercicesComptables();

const { errors, isSubmitting, submit } = useSubmit();
const form = ref({
  exercice_comptable_id: exerciceComptableStore.activeId,
  lieu: "",
  communications: "",
});

const loading = ref(false);
watchEffect(async () => {
  loading.value = true;
  if (id !== "new") {
    await exerciceStore.fetchExercice(id);
    form.value = {
      exercice_categorie_id: null,
      ...exerciceStore.active.data,
      heure: exerciceStore.active.data?.heure?.slice(0, 5),
    };
  }
  loading.value = false;
});

// On n'affiche que les catégories actives, en conservant la catégorie
// actuellement sélectionnée même si elle a été désactivée.
const categories = computed(() =>
  exerciceCategorieStore.liste.filter((c) => c.statut || c.id == form.value.exercice_categorie_id),
);
const localites = computed(() => localiteStore.liste);
const hasEditPermission = useHasPermission(permissions.EXERCICE.MODIFICATION);

watchEffect(() => {
  if (id === "new") {
    form.value.duree = categories.value.find(
      (e) => e.id == form.value.exercice_categorie_id,
    )?.duree_base;
  }
});

const router = useRouter();

const save = async () => {
  const action = (form.value.id || 0) === 0 ? "createExercice" : "saveExercice";
  const { ok, data } = await submit(
    () => exerciceStore[action](form.value),
    "Erreur lors de l'enregistrement",
    action === "createExercice" ? "Exercice créé" : "Modifications enregistrées",
  );
  if (!ok) {
    return;
  }
  if (id === "new") {
    router.push("/exercices/" + data.id);
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <base-card>
      <template #header>
        <span></span>
        <button
          :disabled="isSubmitting"
          v-if="hasEditPermission"
          type="submit"
          class="btn btn-outline-primary"
        >
          {{ (form.id || 0) === 0 ? "Ajouter" : "Sauvegarder" }}
        </button>
      </template>
      <template #body>
        <base-input
          v-model="form.designation"
          label="Designation"
          required
          :readonly="!hasEditPermission"
          :error="errors['designation']"
          class="mb-3"
        />
        <base-select
          v-model="form.exercice_categorie_id"
          label="Catégorie"
          :options="categories"
          :disabled="!hasEditPermission"
          :required="true"
          class="mb-3"
          :error="errors['exercice_categorie_id']"
        />
        <div class="row">
          <div class="col-6">
            <base-input
              v-model="form.date"
              label="Date"
              type="date"
              required
              :readonly="!hasEditPermission"
              :error="errors['date']"
              class="mb-3"
            >
              <template #prepend-text>
                <font-awesome-icon :icon="['far', 'calendar-alt']" />
              </template>
            </base-input>
          </div>
          <div class="col-6">
            <base-input
              v-model="form.heure"
              label="Heure de début"
              type="time"
              required
              :readonly="!hasEditPermission"
              :error="errors['heure']"
              class="mb-3"
            >
              <template #prepend-text>
                <font-awesome-icon :icon="['far', 'clock']" />
              </template>
            </base-input>
          </div>
        </div>
        <div class="row">
          <div class="col-6">
            <base-input
              v-model="form.duree"
              label="Durée"
              type="number"
              required
              :readonly="!hasEditPermission"
              min="1"
              max="780"
              :error="errors['duree']"
              class="mb-3"
            >
              <template #prepend-text>
                <font-awesome-icon :icon="['fas', 'hourglass-end']" />
              </template>
              <template #append-text> min </template>
            </base-input>
          </div>
        </div>
        <div class="row">
          <div class="col-6">
            <base-select
              v-model="form.localite_id"
              label="Localité"
              :options="localites"
              :disabled="!hasEditPermission"
              :required="true"
              :error="errors['localite_id']"
              class="mb-3"
            />
          </div>
          <div class="col-6">
            <base-input
              v-model="form.lieu"
              label="Lieu"
              :readonly="!hasEditPermission"
              :error="errors['lieu']"
              class="mb-3"
            />
          </div>
        </div>
        <base-textarea
          v-model="form.communications"
          label="Communications"
          :readonly="!hasEditPermission"
          :error="errors['communications']"
          class="mb-3"
        />
      </template>
    </base-card>
  </form>
</template>
