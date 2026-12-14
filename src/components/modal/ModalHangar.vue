<script setup>
import { reactive } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useEmplacementStore } from "../../stores/materiel/Emplacement.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import SelectCouleur from "../materiel/SelectCouleur.vue";
import SelectEmplacement from "../materiel/SelectEmplacement.vue";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const localiteStore = useLocaliteStore();
await localiteStore.fetchLocalites();

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  statut: true,
  est_etiquete: false,
  est_compartimentable: false,
  parent_id: null,
  ...data,
  hangar: { rue: "", no_rue: "", localite_id: null, ...data?.hangar },
});

const emplacementStore = useEmplacementStore();
const { closeModal } = useModalStore();
const notify = useNotification();

const save = async () => {
  if (!form.couleur_id) {
    notify.warning("Veuillez sélectionner une couleur");
    return;
  }
  if (!form.hangar.localite_id) {
    notify.warning("Veuillez sélectionner une localité");
    return;
  }

  const { ok } = await submit(() =>
    ((form.id || 0) === 0 ? emplacementStore.addEmplacement : emplacementStore.updateEmplacement)(
      form,
    ),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un hangar</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="modal-body">
      <legend class="w-auto px-2 fs-6 mb-2">Emplacement</legend>
      <fieldset class="border rounded p-3 mb-3">
        <base-input
          v-model="form.designation"
          label="Désignation"
          required
          :error="errors['designation']"
          class="mb-3"
        />
        <div class="row mb-3">
          <select-couleur v-model="form.couleur_id" label="Couleur" class="col-6 mb-3" />
          <select-emplacement
            v-model="form.parent_id"
            label="Emplacement parent"
            :emplacement-id-to-ignore="form.id ?? -1"
            :emplacement-racine="true"
            :filtre="(e) => !!e.statut || e.id === form.parent_id"
            class="col-6"
          />
        </div>
        <div class="d-flex gap-3 mb-3">
          <base-checkbox v-model="form.est_etiquete" label="Est étiqueté" />
          <base-checkbox v-model="form.est_compartimentable" label="Est compartimenté" />
          <base-checkbox v-model="form.statut" label="Actif" />
        </div>
        <base-input
          v-model="form.remarque"
          label="Remarque"
          :error="errors['remarque']"
          class="mb-0"
        />
      </fieldset>
      <legend class="w-auto px-2 fs-6 mb-2">Hangar</legend>
      <fieldset class="border rounded p-3">
        <div class="row mb-3">
          <div class="col-7">
            <base-input v-model="form.hangar.rue" label="Rue" :error="errors['rue']" />
          </div>
          <div class="col-5">
            <base-input v-model="form.hangar.no_rue" label="Numéro" :error="errors['no_rue']" />
          </div>
        </div>
        <base-select
          v-model="form.hangar.localite_id"
          :required="true"
          label="Localité"
          class="mb-0"
          :error="errors['localite_id']"
          :options="localiteStore.liste"
        />
      </fieldset>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
