<script setup>
import { computed, reactive, watch } from "vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useTarifGrilleStore } from "../../stores/facturation/TarifGrille.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { TARIF_SECTION, tarifSections } from "../../tools/facturation.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const tarifGrilleStore = useTarifGrilleStore();
const uniteStore = useUniteStore();

const form = reactive({
  section: TARIF_SECTION.VEHICULE,
  designation: "",
  actif: true,
  ...data,
  // Copie : les lignes sont modifiées avant l'enregistrement
  composantes: (data.composantes ?? []).map((c) => ({ ...c })),
});

const computedData = computed(() => {
  const section = tarifSections.find((s) => s.id === form.section);
  const unites = uniteStore.liste.filter((u) => section.unites?.includes(u.id) ?? true);
  const usedIds = form.composantes.map((c) => c.type_unite_id);

  return {
    section,
    unites,
    freeUnites: unites.filter((u) => !usedIds.includes(u.id)),
    // Chaque ligne propose son unité et celles encore libres
    unitesParLigne: usedIds.map((id) =>
      unites.filter((u) => u.id === id || !usedIds.includes(u.id)),
    ),
    canAdd: usedIds.length < (section.prixUnique ? 1 : unites.length),
  };
});

const addComposante = () =>
  form.composantes.push({
    type_unite_id: computedData.value.freeUnites[0]?.id,
    designation: "",
    prix: null,
  });
const removeComposante = (index) => form.composantes.splice(index, 1);

if (form.composantes.length === 0) {
  addComposante();
}

// Seuls les prix dans une unité de la nouvelle section sont gardés
watch(
  () => form.section,
  () => {
    const { section, unites } = computedData.value;
    const kept = form.composantes.filter((c) => unites.some((u) => u.id === c.type_unite_id));
    form.composantes = section.prixUnique ? kept.slice(0, 1) : kept;
    if (form.composantes.length === 0) {
      addComposante();
    }
  },
);

const { closeModal } = useModalStore();
const { errors, isSubmitting, submit } = useSubmit();

const save = async () => {
  const tarif = {
    ...form,
    composantes: form.composantes.map((c, index) => ({
      ...c,
      // Le libellé n'est demandé que dans les sections où la facture l'imprime
      designation: c.designation || form.designation,
      tri: index,
    })),
  };
  const action = form.id ? "updateTarif" : "addTarif";
  const { ok } = await submit(() => tarifGrilleStore[action](form.tarif_grille_id, tarif));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ form.id ? "Modifier" : "Ajouter" }} un tarif</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-select
        v-model="form.section"
        label="Section"
        required
        :options="tarifSections"
        :error="errors['section']"
        class="mb-3"
      />
      <base-input
        v-model="form.designation"
        label="Désignation"
        required
        :error="errors['designation']"
        class="mb-3"
      />
      <table class="table table-sm">
        <thead>
          <tr>
            <th>Unité</th>
            <th v-if="computedData.section.avecLibelle">Libellé sur la facture</th>
            <th>Prix</th>
            <th v-if="form.composantes.length > 1"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(composante, i) in form.composantes" :key="i">
            <td>
              <base-select
                v-model="composante.type_unite_id"
                aria-label="Unité"
                display-key="unite"
                required
                :options="computedData.unitesParLigne[i]"
                :error="errors[`composantes.${i}.type_unite_id`]"
              />
            </td>
            <td v-if="computedData.section.avecLibelle">
              <base-input
                v-model="composante.designation"
                aria-label="Libellé sur la facture"
                required
                :error="errors[`composantes.${i}.designation`]"
              />
            </td>
            <td>
              <base-input
                v-model="composante.prix"
                aria-label="Prix"
                type="number"
                min="0"
                step="0.01"
                required
                :error="errors[`composantes.${i}.prix`]"
              >
                <template #append-text>CHF</template>
              </base-input>
            </td>
            <td v-if="form.composantes.length > 1" class="text-center">
              <button
                aria-label="Supprimer le prix"
                type="button"
                class="btn btn-outline-danger border-0"
                @click="removeComposante(i)"
              >
                <font-awesome-icon :icon="['far', 'trash-alt']" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <button
        v-if="computedData.canAdd"
        type="button"
        class="btn btn-outline-primary mb-3"
        @click="addComposante"
      >
        Ajouter un prix
        <font-awesome-icon :icon="['far', 'plus-square']" />
      </button>
      <base-checkbox v-model="form.actif" label="Actif" />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
