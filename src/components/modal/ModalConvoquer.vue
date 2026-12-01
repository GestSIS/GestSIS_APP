<script setup>
import { computed, reactive, ref } from "vue";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useConvocationParamStore } from "../../stores/exercice/ConvocationParam.js";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import ConvocationService from "/src/services/ConvocationService.js";
import { useNotification } from "../../composables/useNotification.js";
import { useDownload } from "../../composables/useDownload.js";

const notify = useNotification();

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const exerciceComptableStore = useExerciceComptableStore();
const convocationParamStore = useConvocationParamStore();

const errors = ref({});
const form = ref({
  sapeurIds: [],
});
const params = reactive({
  affichage_duree: true,
  affichage_pour_info: true,
  ...convocationParamStore.params,
});

if (data.remount) {
  form.value = data.save;
}

const exerciceComptableId = computed(() => exerciceComptableStore.activeId);

const { showModal, closeModal } = useModalStore();
const { download } = useDownload();

const convoquer = () => {
  download(
    () => ConvocationService.downloadConvocations(exerciceComptableId.value, form.value),
    "Erreur lors de la génération des convocations",
  );
};
// Les textes saisis sont mémorisés pour les prochaines convocations, mais
// seulement avec le droit de modification des exercices (sinon ils ne valent que
// pour cette impression).
const hasEditPermission = useHasPermission(permissions.EXERCICE.MODIFICATION);
const saveParam = () => {
  if (hasEditPermission.value) {
    convocationParamStore
      .updateConvocationParams(params)
      .then(() => notify.success("Paramètres de convocation enregistrés."))
      .catch((err) =>
        notify.alert(
          err?.message || "Erreur lors de l'enregistrement des paramètres de convocation.",
        ),
      );
  }
};
const select = () => {
  const save = {
    ...data,
    remount: true,
    save: { ...form.value },
  };
  const callback = (res) => {
    if (res) {
      save.save.sapeurIds = res.tous;
    }
    showModal({
      component: "ModalConvoquer",
      size: 1,
      callback,
      data: save,
    });
    return Promise.resolve(false);
  };
  showModal({
    component: "ModalSapeurSelect",
    size: 1,
    callback,
    data: {
      ids: form.value.sapeurIds.slice(0) ?? [],
    },
  });
};
const resetSelection = () => {
  form.value.sapeurIds = [];
};
</script>

<template>
  <form @submit.prevent="convoquer">
    <div class="modal-header">
      <h5 class="modal-title">Convocations</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <div class="row mb-3">
        <div class="col-12 mb-3">
          <span v-if="!form.sapeurIds.length" class="me-3">Tous les sapeurs actifs</span>
          <span v-else-if="form.sapeurIds.length === 1" class="me-3">1 sapeur sélectionné</span>
          <span v-else class="me-3">{{ form.sapeurIds.length }} sapeurs sélectionnés</span>
          <button class="me-3 btn btn-outline-primary" type="button" @click="select()">
            Sélection des sapeurs
          </button>
          <button
            v-if="form.sapeurIds.length"
            class="btn btn-outline-secondary"
            type="button"
            @click="resetSelection()"
          >
            Annuler la sélection
          </button>
        </div>
        <hr />
        <div class="col-12">
          <h6>Informations</h6>
          <base-input
            v-model="params.titre"
            required
            placeholder="Convocation"
            aria-label="Titre"
            class="mb-3"
            @blur="saveParam"
          >
            <template #prepend-text>Titre</template>
          </base-input>
          <base-checkbox
            v-model="params.affichage_duree"
            class="mb-3"
            label="Affichage de la durée"
            @change="saveParam"
          />
          <base-checkbox
            v-model="params.affichage_pour_info"
            class="mb-3"
            label="Affichage des personnes 'Pour information'"
            @change="saveParam"
          />
          <base-input
            v-model="params.texte_pour_info"
            :disabled="!params.affichage_pour_info"
            placeholder="Pour information"
            aria-label="Pour information"
            class="mb-3"
            @blur="saveParam"
          >
            <template #prepend-text>
              Info
              <font-awesome-icon
                v-tooltip.bottom="
                  'Ce texte sera affiché pour les sapeurs ajouté à un exercice mais qui ne sont pas convoqué officiellement.'
                "
                class="ms-1"
                :icon="['far', 'question-circle']"
              />
            </template>
          </base-input>
        </div>
      </div>
      <hr />
      <base-textarea
        v-model="params.texte_debut"
        label="Texte de début de convocation"
        rows="4"
        @blur="saveParam"
        :error="errors['texte_debut']"
        class="mb-3"
      />
      <base-textarea
        v-model="params.texte_fin"
        label="Texte de fin de convocation"
        rows="4"
        @blur="saveParam"
        :error="errors['texte_fin']"
        class="mb-3"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button type="submit" class="btn btn-primary">Convoquer</button>
    </div>
  </form>
</template>
