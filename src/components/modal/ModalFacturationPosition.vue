<script setup>
import { computed, reactive, ref } from "vue";
import PositionsDepuisTarif from "../facturation/PositionsDepuisTarif.vue";
import { useSubmit } from "../../composables/useSubmit.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useUniteStore } from "../../stores/common/Unite.js";
import { useInterventionFacturationStore } from "../../stores/facturation/InterventionFacturation.js";
import { useTarifGrilleStore } from "../../stores/facturation/TarifGrille.js";
import { UNITE, tarifSections, tarifsProposes } from "../../tools/facturation.js";
import { formatNumber } from "../../tools/formatters.js";

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const facturationStore = useInterventionFacturationStore();
const tarifGrilleStore = useTarifGrilleStore();
const uniteStore = useUniteStore();

const form = reactive({
  designation: "",
  complement: "",
  quantite: 1,
  type_unite_id: UNITE.PIECE,
  prix: null,
  ...data.position,
});
const file = ref(null);

const TYPE = { TARIF: "tarif", LIBRE: "libre", INFORMATION: "information" };

const grille = tarifGrilleStore.liste.find((g) => g.id === data.tarifGrilleId);
const groupes = tarifSections
  .map((section) => ({
    label: section.designation,
    options: tarifsProposes(grille, section.id),
  }))
  .filter((groupe) => groupe.options.length > 0);

const hasTarifs = groupes.length > 0;
const initialType = () => {
  if (data.position) {
    return data.position.information ? TYPE.INFORMATION : TYPE.LIBRE;
  }
  return hasTarifs ? TYPE.TARIF : TYPE.LIBRE;
};
const type = ref(initialType());
const positionsTarif = ref([]);

const computedData = computed(() => ({
  // Une position enregistrée ne garde pas le tarif dont elle vient
  types: [
    ...(data.position ? [] : [{ value: TYPE.TARIF, label: "Tarif SIS", disabled: !hasTarifs }]),
    { value: TYPE.LIBRE, label: "Position libre" },
    { value: TYPE.INFORMATION, label: "Information" },
  ],
  isTarif: type.value === TYPE.TARIF,
  isInformation: type.value === TYPE.INFORMATION,
  canSave: type.value !== TYPE.TARIF || positionsTarif.value.some((p) => p.quantite !== ""),
  montant: formatNumber(Math.round(form.quantite * form.prix * 100) / 100),
}));

const { closeModal } = useModalStore();
const { errors, isSubmitting, submit } = useSubmit();

// Les erreurs d'un ajout portent sur la liste des positions
const fieldError = (field) => errors.value[field] ?? errors.value[`positions.0.${field}`];

// Positions déjà ajoutées quand seul l'envoi du justificatif a échoué
let added = null;

const add = () => {
  const { isTarif, isInformation } = computedData.value;
  const positions = isTarif ? positionsTarif.value.filter((p) => p.quantite !== "") : [form];
  return facturationStore.addPositions(
    positions.map((p, index) => ({
      ...p,
      // Le complément d'un tarif à plusieurs prix n'est imprimé qu'une fois
      complement: index === 0 ? form.complement : "",
      information: isInformation,
    })),
  );
};

const save = async () => {
  const { ok } = await submit(async () => {
    if (data.position) {
      await facturationStore.updatePosition({
        ...form,
        information: computedData.value.isInformation,
      });
    } else {
      added ??= await add();
    }
    if (file.value) {
      await facturationStore.addJustificatif(form.id ?? added[0].id, file.value);
    }
  });
  if (ok) {
    closeModal();
  }
};
const removeJustificatif = async () => {
  const { ok } = await submit(
    () => facturationStore.removeJustificatif(data.position),
    "Erreur lors de la suppression du justificatif",
  );
  if (ok) {
    form.justificatif_filename = null;
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ data.position ? "Modifier" : "Ajouter" }} une position</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-radio
        v-model="type"
        label="Type de position"
        button-style
        size="sm"
        :options="computedData.types"
        class="mb-3"
      />
      <p v-if="!data.position && !hasTarifs" class="small text-body-secondary">
        La grille n'a aucun tarif.
      </p>
      <positions-depuis-tarif
        v-if="computedData.isTarif"
        v-model="positionsTarif"
        :groupes="groupes"
      />
      <template v-else>
        <p v-if="form.titre" class="fw-bold">{{ form.titre }}</p>
        <base-input
          v-model="form.designation"
          label="Désignation"
          maxlength="255"
          required
          :error="fieldError('designation')"
          class="mb-3"
        />
      </template>
      <base-textarea
        v-model="form.complement"
        label="Complément"
        rows="2"
        maxlength="1000"
        :error="fieldError('complement')"
        class="mb-3"
      />
      <div v-if="!computedData.isTarif && !computedData.isInformation" class="row g-3 mb-3">
        <base-input
          v-model="form.quantite"
          label="Quantité"
          type="number"
          min="0.01"
          step="0.01"
          required
          :error="fieldError('quantite')"
          class="col-md-4"
        />
        <base-select
          v-model="form.type_unite_id"
          label="Unité"
          display-key="unite"
          required
          :options="uniteStore.liste"
          :error="fieldError('type_unite_id')"
          class="col-md-4"
        />
        <base-input
          v-model="form.prix"
          label="Prix (négatif pour un rabais)"
          type="number"
          step="0.01"
          required
          :error="fieldError('prix')"
          class="col-md-4"
        >
          <template #append-text>CHF</template>
        </base-input>
        <div class="col-12 d-flex justify-content-between">
          <span>Montant</span>
          <strong>CHF {{ computedData.montant }}</strong>
        </div>
      </div>
      <div v-if="form.justificatif_filename" class="mb-2">
        Justificatif : {{ form.justificatif_filename }}
        <button
          aria-label="Supprimer le justificatif"
          :disabled="isSubmitting"
          type="button"
          class="btn btn-outline-danger border-0"
          @click="removeJustificatif"
        >
          <font-awesome-icon :icon="['far', 'trash-alt']" />
        </button>
      </div>
      <base-input-file
        v-model="file"
        :label="form.justificatif_filename ? 'Remplacer le justificatif' : 'Justificatif'"
        accept=".pdf,.jpg,.jpeg,.png"
        :error="errors['justificatif_file']"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button
        :disabled="isSubmitting || !computedData.canSave"
        type="submit"
        class="btn btn-primary"
      >
        {{ data.position ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
