<script setup>
import { useMesInfosStore } from "../../stores/mesinfos/MesInfos";
import { useExcuseParamStore } from "../../stores/exercice/ExcuseParam.js";
import { useExcuseTypeStore } from "../../stores/exercice/ExcuseType.js";
import { useAuthStore } from "../../stores/auth/Auth.js";
import { computed, ref, watch } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useModalStore } from "../../stores/common/Modal";
import { useSubmit } from "../../composables/useSubmit.js";
import { EXERCICE_STATUT } from "../../tools/exercice.js";

const { callback, data } = defineProps({
  callback: {
    type: Function,
    default: () => Promise.resolve(),
  },
  data: {
    type: Object,
    default: () => {},
  },
});

const infosStore = useMesInfosStore();
const excuseParamStore = useExcuseParamStore();
const excuseTypeStore = useExcuseTypeStore();
const authStore = useAuthStore();
const notify = useNotification();

// N'affiche le nom du SIS dans le select que si le sapeur a un profil dans plusieurs SIS.
const sapeurDansPlusieursSis = computed(
  () => Object.keys(authStore.organisation.sapeurs ?? {}).length > 1,
);

// Les exercices peuvent provenir de plusieurs SIS (ex. depuis Accueil) : exercice_id seul n'est pas
// unique dans ce cas (chaque SIS a sa propre séquence), donc on identifie chaque option par un
// couple (sis_key, exercice_id) plutôt que par exercice_id seul.
const excuses = ref(
  (data.exercices ?? []).map((e) => ({ ...e, uid: `${e.sis_key ?? ""}:${e.exercice_id}` })),
);
const initialExcuse = excuses.value.find(
  (e) => e.exercice_id === data.exerciceId && (data.sisKey == null || e.sis_key === data.sisKey),
);

const { errors, isSubmitting, submit } = useSubmit();
const selectedUid = ref(initialExcuse?.uid ?? "");
const activeExcuse = ref({
  excuse_statut: 0,
  justificatif_file: null,
  remarque: initialExcuse?.remarque ?? "",
  exercice_id: initialExcuse?.exercice_id ?? 0,
  justification: initialExcuse?.justification ?? "",
  excuse_type_id: initialExcuse?.excuse_type_id ?? 0,
});

const activeExercice = computed(() => excuses.value.find((e) => e.uid === selectedUid.value));

// Sis de l'exercice actuellement sélectionné dans le select : sinon on suit le SIS actif comme avant.
const sisKey = computed(() => activeExercice.value?.sis_key ?? data.sisKey ?? null);

watch(selectedUid, () => {
  activeExcuse.value.exercice_id = activeExercice.value?.exercice_id ?? 0;
});

const excuseParams = computed(
  () => data.excuseParamsBySis?.[sisKey.value] ?? data.excuseParams ?? excuseParamStore.params,
);
const excuseTypes = computed(() =>
  (data.excuseTypesBySis?.[sisKey.value] ?? data.excuseTypes ?? excuseTypeStore.liste).filter(
    (e) => e.statut == 1,
  ),
);

const { closeModal } = useModalStore();
const estDansLeDelai = (date) => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  var delay = new Date(date);
  delay.setDate(delay.getDate() + excuseParams.value.delai_excuse);
  return now <= delay;
};

// Raison pour laquelle on ne peut pas s'excuser pour l'exercice sélectionné (null = possible).
const blocage = computed(() => {
  const exercice = activeExercice.value;
  if (!exercice) {
    return { classe: "text-warning", message: "Sélectionnez un exercice" };
  }
  if (!excuseParams.value?.actif) {
    return {
      classe: "text-danger",
      message: "Les excuses via GestSIS ne sont pas activées pour ce SIS.",
    };
  }
  if (exercice.statut === EXERCICE_STATUT.ANNULE) {
    return { classe: "text-warning", message: "Exercice annulé" };
  }
  if (!exercice.convoque) {
    return {
      classe: "text-warning",
      message: "Vous n'êtes pas convoqué à cet exercice, vous ne pouvez pas vous excuser.",
    };
  }
  if (exercice.excuse_type_id) {
    return { classe: "text-success", message: "Excuse déjà saisie" };
  }
  if (!estDansLeDelai(exercice.date)) {
    return {
      classe: "text-warning",
      message: `Délai d'excuse (${excuseParams.value.delai_excuse} jours) dépassé pour cet exercice !`,
    };
  }
  return null;
});

const validate = async () => {
  const { ok } = await submit(
    () => infosStore.addMonExcuse(activeExcuse.value, sisKey.value),
    "Erreur lors de la création de l'excuse",
    "Excuse enregistrée",
  );
  if (ok) {
    callback();
    closeModal();
  }
};
const close = () => {
  closeModal();
  notify.warning("Excuse non enregistrée");
};
</script>

<template>
  <form @submit.prevent="validate">
    <div class="modal-header">
      <h5 class="modal-title">S'excuser</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="close"></button>
    </div>
    <div class="modal-body">
      <base-select
        v-model="selectedUid"
        class="mb-3"
        :error="errors['exercice_id']"
        :options="excuses"
        :formatter="
          (e) =>
            new Date(e.date).toLocaleDateString('fr-CH').slice(0, 10) +
            ' - ' +
            e.categorie +
            ' (' +
            e.designation +
            ')' +
            (e.sis_nom && sapeurDansPlusieursSis ? ' [' + e.sis_nom + ']' : '')
        "
        value-key="uid"
        label="Exercice"
        required
      />
      <p v-if="blocage" :class="blocage.classe">{{ blocage.message }}</p>
      <template v-else>
        <base-select
          v-model="activeExcuse.excuse_type_id"
          class="mb-3"
          :error="errors['excuse_type_id']"
          :options="excuseTypes"
          label="Excuse type"
          required
        />
        <base-textarea
          v-model="activeExcuse.remarque"
          label="Raison"
          required
          :error="errors['remarque']"
          class="mb-3"
        />
        <div class="mb-3">
          <base-input-file
            v-model="activeExcuse.justificatif_file"
            label="Justificatif"
            accept="application/pdf"
          />
        </div>
      </template>
    </div>
    <div class="modal-footer">
      <button :disabled="isSubmitting || !!blocage" type="submit" class="btn btn-outline-primary">
        Valider
      </button>
      <button type="button" class="btn btn-outline-secondary" @click="close">Annuler</button>
    </div>
  </form>
</template>
