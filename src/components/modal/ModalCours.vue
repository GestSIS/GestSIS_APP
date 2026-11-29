<script setup>
import { computed, reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useGradeStore } from "../../stores/sapeur/Grade.js";
import { useFonctionStore } from "../../stores/sapeur/Fonction.js";
import { useCoursStore } from "../../stores/sapeur/Cours.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  actif: 1,
  abreviation: "",
  ...data,
});

const coursStore = useCoursStore();
const gradeStore = useGradeStore();
const fonctionStore = useFonctionStore();
const grades = computed(() => gradeStore.liste);
const fonctions = computed(() =>
  fonctionStore.liste.filter((f) => f.actif || f.id === form.fonction_id),
);
const cours = computed(() => coursStore.liste);

const { closeModal } = useModalStore();

const save = async () => {
  const { ok } = await submit(() =>
    (form?.id ? coursStore.updateCours : coursStore.addCours)(form),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un cours</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input v-model="form.tri" label="Tri" required :error="errors['tri']" class="mb-3" />
      <base-input
        v-model="form.abreviation"
        label="Abréviation"
        required
        :error="errors['abreviation']"
        class="mb-3"
      />
      <base-input
        v-model="form.designation"
        label="Désignation"
        required
        :error="errors['designation']"
        class="mb-3"
      />
      <base-input v-model="form.duree" label="Durée" required :error="errors['duree']" class="mb-3">
        <template #append-text> jours </template>
      </base-input>
      <base-select
        v-model="form.precedent_id"
        class="mb-3"
        :error="errors['precedent_id']"
        :options="cours"
        label="Cours précédent"
        base-option="-"
        :base-value="null"
      />
      <base-select
        v-model="form.grade_id"
        class="mb-3"
        :error="errors['grade_id']"
        :options="grades"
        label="Grade"
        base-option="-"
        :base-value="null"
      />
      <base-select
        v-model="form.fonction_id"
        class="mb-3"
        :error="errors['fonction_id']"
        :options="fonctions"
        display-key="nom"
        label="Fonction"
        base-option="-"
        :base-value="null"
      />
      <base-input
        v-model="form.validite_debut"
        label="Validité début"
        type="date"
        :error="errors['validite_debut']"
        class="mb-3"
      />
      <base-input
        v-model="form.validite_fin"
        label="Validité fin"
        type="date"
        :error="errors['validite_fin']"
        class="mb-3"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
