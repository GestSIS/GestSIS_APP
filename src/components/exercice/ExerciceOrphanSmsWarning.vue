<script setup>
import { computed, watch } from "vue";
import { useExerciceStore } from "../../stores/exercice/Exercice.js";
import { useSmsStore } from "../../stores/sms/Sms.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import permissions from "../../composables/permissions.js";

const { exerciceId, presenceSapeurIds } = defineProps({
  exerciceId: {
    type: String,
    required: true,
  },
  presenceSapeurIds: {
    type: Array,
    default: () => [],
  },
});

const exerciceStore = useExerciceStore();
const smsStore = useSmsStore();
const { confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const hasSmsLecturePermission = useHasPermission(permissions.SMS.LECTURE);
const hasSmsEnvoiePermission = useHasPermission(permissions.SMS.ENVOIE);
const canCancel = computed(() => hasSmsLecturePermission.value && hasSmsEnvoiePermission.value);

// Un retrait de sapeur peut annuler des SMS côté API : on recharge à chaque changement des présences
watch(
  () => [canCancel.value, exerciceId, presenceSapeurIds.join()],
  () => canCancel.value && exerciceStore.fetchExerciceSms(exerciceId),
  { immediate: true },
);

// date_envoie est l'heure de Zurich telle que saisie, malgré le « Z » ajouté par l'API
const computedData = computed(() =>
  (exerciceStore.active.sms ?? [])
    .filter(
      (sms) => sms.exercice_id == exerciceId && new Date(sms.date_envoie.slice(0, 19)) > new Date(),
    )
    .map((sms) => ({
      smsId: sms.id,
      numeros: sms.sms_numeros.filter(
        (n) =>
          n.sapeur_id &&
          n.transaction_reference &&
          !n.date_annulation &&
          !presenceSapeurIds.includes(n.sapeur_id),
      ),
    }))
    .filter((sms) => sms.numeros.length),
);

const names = computed(() => [
  ...new Set(
    computedData.value.flatMap((sms) =>
      sms.numeros.map((n) => (n.sapeur ? `${n.sapeur.nom} ${n.sapeur.prenom}` : n.numero)),
    ),
  ),
]);

const cancel = async () => {
  if (
    await confirm(
      "Annuler les SMS planifiés de ces personnes ?",
      "Les autres destinataires recevront toujours le SMS.",
    )
  ) {
    await submit(
      () =>
        Promise.all(
          computedData.value.map((sms) =>
            smsStore.cancelSms(
              sms.smsId,
              sms.numeros.map((n) => n.id),
            ),
          ),
        ),
      "Erreur lors de l'annulation des SMS",
      "SMS annulés.",
    );
  }
};
</script>

<template>
  <div v-if="canCancel && names.length" class="alert alert-warning d-flex align-items-center gap-2">
    <font-awesome-icon :icon="['fas', 'triangle-exclamation']" />
    <div class="flex-grow-1">
      {{ names.length }} personne·s retirée·s de l'exercice vont recevoir un SMS planifié :
      {{ names.join(", ") }}
    </div>
    <button class="btn btn-sm btn-outline-danger" :disabled="isSubmitting" @click="cancel">
      Annuler leurs SMS
    </button>
  </div>
</template>
