<script setup>
import { computed, reactive } from "vue";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useBaseDataStore } from "../../stores/common/BaseData.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { NATURE_MUTATION } from "../../tools/sapeur.js";
import { formatAvs } from "../../tools/formatters.js";

const { callback } = defineProps({
  callback: {
    type: Function,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  // Nature de la première mutation : sapeur ou civil
  nature: NATURE_MUTATION.SAPEUR,
  nom: "",
  prenom: "",
  rue: "",
  no_rue: "",
  localite_id: null,
  no_avs: "",
  email: "",
  date_naissance: "",
  suffixe: "",
  incorporation: "",
  remarque: "",
  civilite_id: null,
});

const sapeurStore = useSapeurStore();
const localiteStore = useLocaliteStore();
const baseDataStore = useBaseDataStore();
const localites = computed(() => localiteStore.liste);
const civilites = computed(() => baseDataStore.civilites);

const natureOptions = [
  { value: NATURE_MUTATION.SAPEUR, label: "Sapeur" },
  { value: NATURE_MUTATION.CIVIL, label: "Civil" },
];

const { closeModal } = useModalStore();

const save = async () => {
  const { ok, data } = await submit(async () => {
    const sapeur = await sapeurStore.createSapeur(form);
    return callback(sapeur.id) ?? Promise.resolve();
  });
  // Le callback peut renvoyer false pour garder la modale ouverte
  if (ok && (data ?? true)) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">
        Ajouter un {{ form.nature === NATURE_MUTATION.SAPEUR ? "sapeur" : "civil" }}
      </h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-radio label="Type" v-model="form.nature" :options="natureOptions" inline class="mb-3" />
      <base-select
        v-model="form.civilite_id"
        :required="true"
        class="mb-3"
        :error="errors['civilite_id']"
        label="Civilité"
        :options="civilites"
      />
      <div class="mb-3 row">
        <div class="col-6">
          <base-input v-model="form.nom" label="Nom" required :error="errors['nom']" />
        </div>
        <div class="col-6">
          <base-input v-model="form.prenom" label="Prénom" required :error="errors['prenom']" />
        </div>
      </div>
      <div class="mb-3 row">
        <div class="col-4">
          <base-select
            v-model="form.localite_id"
            :required="true"
            :error="errors['localite_id']"
            label="Localité"
            :options="localites"
          />
        </div>
        <div class="col-6">
          <base-input v-model="form.rue" label="Rue" :error="errors['rue']" />
        </div>
        <div class="col-2">
          <base-input v-model="form.no_rue" label="N°" :error="errors['no_rue']" />
        </div>
      </div>
      <base-input
        v-model="form.no_avs"
        label="N° AVS"
        :error="errors['no_avs']"
        class="mb-3"
        @blur="form.no_avs = formatAvs(form.no_avs)"
      />
      <div class="mb-3 row">
        <div class="col-6">
          <base-input v-model="form.email" label="Email" type="email" :error="errors['email']">
            <template #prepend-text>
              <font-awesome-icon icon="envelope" />
            </template>
          </base-input>
        </div>
        <div class="col-6">
          <base-input v-model="form.iban" label="Iban" :error="errors['iban']">
            <template #prepend-text>
              <font-awesome-icon :icon="['fas', 'building-columns']" />
            </template>
          </base-input>
        </div>
      </div>
      <div v-if="form.nature === NATURE_MUTATION.SAPEUR" class="row mb-3">
        <div class="col-6">
          <base-input
            v-model="form.date_naissance"
            label="Date de naissance"
            type="date"
            :error="errors['date_naissance']"
          >
            <template #prepend-text>
              <font-awesome-icon :icon="['far', 'calendar-alt']" />
            </template>
          </base-input>
        </div>
        <div class="col-6">
          <base-input v-model="form.suffixe" :error="errors['suffixe']">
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
      <!-- Début de la mutation sapeur ou civile créée avec la personne -->
      <base-input
        v-model="form.incorporation"
        label="Date incorporation"
        type="date"
        :error="errors['incorporation']"
        class="mb-3"
      >
        <template #prepend-text>
          <font-awesome-icon :icon="['far', 'calendar-alt']" />
        </template>
      </base-input>
      <base-textarea
        v-model="form.remarque"
        label="Remarques"
        rows="3"
        :error="errors['remarque']"
        class="mb-3"
      />
    </div>
    <div class="modal-footer">
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">Ajouter</button>
      <button type="button" class="btn btn-outline-secondary" @click="closeModal()">Annuler</button>
    </div>
  </form>
</template>
