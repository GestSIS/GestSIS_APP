<script setup>
import { reactive } from "vue";
import { useSubmit } from "../../composables/useSubmit.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useFactureStore } from "../../stores/facturation/Facture.js";
import { toLocalIsoDate } from "../../tools/index.js";

// Étapes d'une facture qui ne demandent qu'une date. `data.action` : action du store.
const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const textes = {
  comptabiliser: {
    titre: "Comptabiliser la facture",
    info: "La facture est marquée comme comptabilisée. Aucune écriture n'est créée dans GestSIS pour le moment.",
    date: "Date de comptabilisation",
    bouton: "Comptabiliser",
  },
  comptabiliserPaiement: {
    titre: "Comptabiliser le paiement",
    info: "Le paiement est marqué comme comptabilisé. Aucune écriture n'est créée dans GestSIS pour le moment.",
    date: "Date de comptabilisation",
    bouton: "Comptabiliser",
  },
  annuler: {
    titre: "Annuler la facture",
    info: "Plus rien n'est dû. La facture garde son numéro et l'intervention redevient modifiable.",
    date: "Date d'annulation",
    bouton: "Annuler la facture",
  },
};
const texte = textes[data.action];

const factureStore = useFactureStore();
const form = reactive({ date: toLocalIsoDate() });

const { closeModal } = useModalStore();
const { errors, isSubmitting, submit } = useSubmit();
const save = async () => {
  const { ok } = await submit(() => factureStore[data.action](data.factureId, form.date));
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">{{ texte.titre }}</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <p>{{ texte.info }}</p>
      <base-input
        v-model="form.date"
        :label="texte.date"
        type="date"
        required
        :error="errors['date']"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="submit" class="btn btn-primary">
        {{ texte.bouton }}
      </button>
    </div>
  </form>
</template>
