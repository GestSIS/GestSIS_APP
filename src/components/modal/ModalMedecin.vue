<script setup>
import { computed, reactive } from "vue";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useMedecinStore } from "../../stores/controleMedical/Medecin.js";
import { useModalStore } from "../../stores/common/Modal.js";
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
  ...data,
});

const localiteStore = useLocaliteStore();
const medecinStore = useMedecinStore();
const localites = computed(() => localiteStore.liste);

const { closeModal } = useModalStore();

const save = async () => {
  const { ok } = await submit(async () => {
    if (form.id) {
      await medecinStore.updateMedecin(form);
    } else {
      await medecinStore.addMedecin(form);
    }
  });
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un médecin</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="form.designation"
        label="Désignation"
        required
        :error="errors['designation']"
        class="mb-3"
      />
      <base-input
        v-model="form.adresse"
        label="Adresse"
        required
        :error="errors['adresse']"
        class="mb-3"
      />
      <base-select
        v-model="form.localite_id"
        placeholder="<Localité>"
        :required="true"
        class="mb-3"
        :error="errors['localite_id']"
        label="Localité"
        :options="localites"
      />
      <base-checkbox class="mb-3" v-model="form.actif" label="Actif" :true-value="1" />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
