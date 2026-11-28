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
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} un cours</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label for="tri">Tri</label>
        <input
          id="tri"
          v-model="form.tri"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['tri'] }"
        />
      </div>
      <div class="mb-5">
        <label for="abreviation">Abréviation</label>
        <input
          id="abreviation"
          v-model="form.abreviation"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['abreviation'] }"
        />
      </div>
      <div class="mb-5">
        <label for="designation">Désignation</label>
        <input
          id="designation"
          v-model="form.designation"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['designation'] }"
        />
      </div>
      <div class="mb-5">
        <label for="duree">Durée</label>
        <div class="input-group">
          <input
            id="duree"
            v-model="form.duree"
            required
            type="text"
            class="form-control form-control-sm"
            :class="{ 'is-invalid': errors['duree'] }"
          />
          <span class="input-group-text">jours</span>
        </div>
      </div>
      <base-select
        v-model="form.precedent_id"
        class="mb-5"
        :class="{ 'is-invalid': errors['precedent_id'] }"
        :options="cours"
        label="Cours précédent"
        base-option="-"
        :base-value="null"
      />
      <base-select
        v-model="form.grade_id"
        class="mb-5"
        :class="{ 'is-invalid': errors['grade_id'] }"
        :options="grades"
        label="Grade"
        base-option="-"
        :base-value="null"
      />
      <base-select
        v-model="form.fonction_id"
        class="mb-5"
        :class="{ 'is-invalid': errors['fonction_id'] }"
        :options="fonctions"
        display-key="nom"
        label="Fonction"
        base-option="-"
        :base-value="null"
      />
      <div class="mb-5">
        <label for="validite_debut">Validité début</label>
        <input
          id="validite_debut"
          v-model="form.validite_debut"
          type="date"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['validite_debut'] }"
        />
      </div>
      <div class="mb-5">
        <label for="validite_fin">Validité fin</label>
        <input
          id="validite_fin"
          v-model="form.validite_fin"
          type="date"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['validite_fin'] }"
        />
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
