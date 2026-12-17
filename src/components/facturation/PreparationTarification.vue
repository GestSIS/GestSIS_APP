<script setup>
import { computed, ref } from "vue";
import permissions from "../../composables/permissions.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useInterventionFacturationStore } from "../../stores/facturation/InterventionFacturation.js";
import { useTarifGrilleStore } from "../../stores/facturation/TarifGrille.js";

const { preparation } = defineProps({
  preparation: { type: Object, required: true },
});

const facturationStore = useInterventionFacturationStore();
const tarifGrilleStore = useTarifGrilleStore();
const hasEditPermission = useHasPermission(permissions.FACTURE.MODIFICATION);

// null = au forfait, sinon facture détaillée avec les tarifs de cette grille
const savedGrilleId = () => (preparation.forfait ? null : preparation.tarif_grille_id);
const grilleId = ref(savedGrilleId());

const computedData = computed(() => {
  const { vehicules, materiels, travaux } = facturationStore;
  return {
    // La grille déjà choisie reste proposée si elle a été désactivée
    grilles: tarifGrilleStore.liste.filter((g) => g.actif || g.id === preparation.tarif_grille_id),
    // Choix perdus en changeant de grille
    hasChoix:
      preparation.facturation_personnel !== null ||
      [...vehicules, ...materiels].some((l) => l.tarif_id !== null) ||
      travaux.some((t) => t.facturation !== null),
  };
});

const { confirm } = useModalStore();
const { submit } = useSubmit();
const updateGrille = async () => {
  const id = grilleId.value;
  if (id === null || id === preparation.tarif_grille_id) {
    // Les tarifs choisis sont conservés : on les retrouve en revenant du forfait à la même grille
    await submit(() => facturationStore.updatePreparation({ forfait: id === null }));
  } else if (
    !computedData.value.hasChoix ||
    (await confirm(
      "Changer de grille de tarifs ?",
      "Les tarifs déjà choisis pour le personnel, les véhicules, le matériel et les travaux seront retirés. Les autres positions sont conservées.",
    ))
  ) {
    await submit(() => facturationStore.updateGrille(id));
  }
  // Après un refus ou une erreur, la liste revient au choix enregistré
  grilleId.value = savedGrilleId();
};
</script>

<template>
  <div class="d-flex align-items-center gap-2">
    <span>Tarification</span>
    <base-select
      v-model="grilleId"
      aria-label="Tarification"
      base-option="Forfait"
      :base-value="null"
      :options="computedData.grilles"
      :disabled="!hasEditPermission"
      @change="updateGrille"
    />
  </div>
</template>
