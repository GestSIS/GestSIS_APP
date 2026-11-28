<script setup>
import { computed, reactive } from "vue";
import { useMaterielStore } from "../../stores/intervention/Materiel.js";
import { useUniteStore } from "../../stores/common/Unite.js";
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
  statut: 1,
  ...data,
  type_unite_id: data?.type_unite_id ?? 0,
});

const materielStore = useMaterielStore();
const uniteStore = useUniteStore();
const unites = computed(() => uniteStore.liste);

const { closeModal } = useModalStore();

const save = async () => {
  const { ok } = await submit(async () => {
    if (form.id) {
      await materielStore.updateMateriel(form);
    } else {
      await materielStore.addMateriel(form);
    }
  });
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} du matériel</h5>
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
        <label for="forfait">Forfait</label>
        <input
          id="forfait"
          v-model="form.forfait"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['forfait'] }"
        />
      </div>
      <div class="mb-5">
        <label for="unite">Unité</label>
        <input
          id="unite"
          v-model="form.unite"
          required
          type="text"
          class="form-control form-control-sm"
          :class="{ 'is-invalid': errors['unite'] }"
        />
      </div>
      <base-select
        v-model="form.type_unite_id"
        class="mb-5"
        :class="{ 'is-invalid': errors['type_unite_id'] }"
        label="Unité type"
        base-option="-"
        :required="true"
        :base-value="0"
        display-key="unite"
        :options="unites"
      />
      <base-checkbox
        v-model="form.statut"
        class="mb-5"
        label="Actif"
        :true-value="1"
        :false-value="0"
      />
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn-solid theme-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
