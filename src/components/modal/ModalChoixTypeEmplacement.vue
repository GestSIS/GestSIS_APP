<script setup>
import { useModalStore } from "../../stores/common/Modal.js";
import { useEmplacementStore } from "../../stores/materiel/Emplacement.js";

const { showModal, closeModal } = useModalStore();
const emplacementStore = useEmplacementStore();

const choisirHangar = () => showModal({ component: "ModalHangar", data: {} });
const choisirEmplacement = () => showModal({ component: "ModalEmplacement", data: {} });
const choisirVehicule = () =>
  showModal({
    component: "ModalArticle",
    data: { vehiculeUniquement: true },
    // La création d'un véhicule crée son emplacement représenté côté serveur sans
    // passer par emplacementStore.addEmplacement, d'où le rafraîchissement manuel.
    callback: () => emplacementStore.fetchEmplacements(),
  });
</script>

<template>
  <div>
    <div class="dialog-header">
      <h5 class="dialog-title">Ajouter un emplacement</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal"></button>
    </div>
    <div class="dialog-body">
      <div class="row g-5">
        <div class="col-4">
          <button
            type="button"
            class="btn-outline theme-primary w-100 py-7 d-flex flex-column align-items-center"
            @click="choisirHangar"
          >
            <font-awesome-icon :icon="['far', 'house']" size="2x" class="mb-3" />
            Hangar
          </button>
        </div>
        <div class="col-4">
          <button
            type="button"
            class="btn-outline theme-primary w-100 py-7 d-flex flex-column align-items-center"
            @click="choisirEmplacement"
          >
            <font-awesome-icon :icon="['fas', 'box']" size="2x" class="mb-3" />
            Emplacement simple
          </button>
        </div>
        <div class="col-4">
          <button
            type="button"
            class="btn-outline theme-primary w-100 py-7 d-flex flex-column align-items-center"
            @click="choisirVehicule"
          >
            <font-awesome-icon :icon="['fas', 'car']" size="2x" class="mb-3" />
            Véhicule
          </button>
        </div>
      </div>
    </div>
    <div class="dialog-footer">
      <button type="button" class="btn-solid theme-secondary" @click="closeModal">Annuler</button>
    </div>
  </div>
</template>
