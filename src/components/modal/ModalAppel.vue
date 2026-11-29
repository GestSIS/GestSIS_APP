<script setup>
import { computed, reactive, watch } from "vue";
import { useInterventionStore } from "../../stores/intervention/Intervention.js";
import { useTelephoneStore } from "../../stores/sapeur/Telephone.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "../../tools/index.js";
import BaseAutocomplete from "/src/components/base/BaseAutocomplete.vue";
import { useSubmit } from "../../composables/useSubmit.js";

const interventionStore = useInterventionStore();
const telephoneStore = useTelephoneStore();
telephoneStore.fetchTelephones();

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  intervention_id: interventionStore.active.id,
  ...data.appel,
  date2: toDateTimeLocalValue(data.appel.date),
});
const min = toDateTimeLocalValue(data.min);
const max = toDateTimeLocalValue(data.max);

const listTelephones = computed(() => telephoneStore.liste);

const { closeModal } = useModalStore();

watch(
  () => form.nom,
  () => {
    let result = listTelephones.value.filter((t) => form.nom.localeCompare(t.nom) === 0);
    if (result.length > 0) {
      form.numero = result[0].numero;
    }
  },
);

const save = async () => {
  // Format back dates to SQL Format
  form.date = fromDateTimeLocalValue(form.date2);

  const { ok } = await submit(() =>
    form.id
      ? interventionStore.editInterventionAppel(form)
      : interventionStore.addInterventionAppel(form),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <div>
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un appel</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="form.date2"
        label="Heure"
        type="datetime-local"
        :min="min"
        :max="max"
        :error="errors['appels.0.date']"
        class="mb-3"
      />
      <div class="mb-3">
        <base-autocomplete
          v-model="form.nom"
          :items="listTelephones.map((t) => t.nom)"
          :error="!!errors['appels.0.nom']"
          title="Correspondant"
        />
      </div>
      <base-input
        v-model="form.numero"
        label="Numéro"
        :error="errors['appels.0.numero']"
        class="mb-3"
      />
      <base-textarea
        v-model="form.commentaire"
        label="Commentaire"
        :error="errors['appels.0.commentaire']"
        class="mb-3"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="button" class="btn btn-primary" @click="save()">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </div>
</template>
