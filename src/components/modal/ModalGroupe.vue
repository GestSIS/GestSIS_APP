<script setup>
import { computed, reactive } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useGroupeStore } from "../../stores/groupe/Groupe.js";
import { useSubmit } from "../../composables/useSubmit.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  parent_id: null,
  ...data,
});

const groupeStore = useGroupeStore();
const groupes = computed(() =>
  groupeStore.liste.map((g) => ({
    ...g,
    label: (g.no ? g.no + " " : "") + g.designation,
  })),
);
const filteredGroupes = computed(() => {
  if (!form.id) {
    return groupes.value;
  }
  // Un groupe ne peut pas devenir son propre descendant : on exclut le
  // groupe édité et tous ses enfants de la liste des parents possibles.
  const rec = (groupeId) => {
    const children = groupeStore.liste.filter((g) => g.parent_id == groupeId);
    return children.flatMap((g) => [g.id, ...rec(g.id)]);
  };
  const excludedIds = new Set([form.id, ...rec(form.id)]);
  return groupes.value.filter((g) => !excludedIds.has(g.id));
});

const { closeModal } = useModalStore();
const save = async () => {
  const { ok } = await submit(() =>
    form.id
      ? groupeStore.updateGroupe({ groupeId: form.id, data: form })
      : groupeStore.createGroupe(form),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un groupe</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input v-model="form.no" label="No" :error="errors['no']" class="mb-3" />
      <base-input
        v-model="form.designation"
        label="Nom"
        required
        :error="errors['designation']"
        class="mb-3"
      />
      <base-select
        v-model="form.parent_id"
        :required="true"
        class="mb-3"
        :error="errors['parent_id']"
        label="Groupe parent"
        base-option="-"
        :base-value="null"
        display-key="label"
        :options="filteredGroupes"
      />
      <base-checkbox
        class="mb-3"
        v-model="form.type"
        label="Groupe d'alarme"
        :true-value="1"
        :false-value="0"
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
