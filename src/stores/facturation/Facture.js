import { defineStore } from "pinia";
import FactureService from "../../services/facturation/FactureService.js";

export const useFactureStore = defineStore("facture", {
  state: () => ({
    liste: [],
    // Facture affichée, avec ses lignes
    active: null,
  }),
  actions: {
    async fetchFactures(exerciceComptableId) {
      this.liste = await FactureService.getFactures(exerciceComptableId);
    },
    async fetchFacture(factureId) {
      this.active = await FactureService.getFacture(factureId);
    },
    async removeFacture(factureId) {
      await FactureService.removeFacture(factureId);
      this.liste = this.liste.filter((f) => f.id !== factureId);
    },
    async comptabiliser(factureId, date) {
      this.active = await FactureService.comptabiliser(factureId, date);
    },
    async annulerComptabilisation(factureId) {
      this.active = await FactureService.annulerComptabilisation(factureId);
    },
    async payer(factureId, paiement) {
      this.active = await FactureService.payer(factureId, paiement);
    },
    async annulerPaiement(factureId) {
      this.active = await FactureService.annulerPaiement(factureId);
    },
    async comptabiliserPaiement(factureId, date) {
      this.active = await FactureService.comptabiliserPaiement(factureId, date);
    },
    async annulerComptabilisationPaiement(factureId) {
      this.active = await FactureService.annulerComptabilisationPaiement(factureId);
    },
    async annuler(factureId, date) {
      this.active = await FactureService.annuler(factureId, date);
    },
    async retablir(factureId) {
      this.active = await FactureService.retablir(factureId);
    },
    async addRappel(factureId, rappel) {
      await FactureService.addRappel(factureId, rappel);
      // Les rappels sont triés par date
      await this.fetchFacture(factureId);
    },
    async removeRappel(factureId, rappelId) {
      await FactureService.removeRappel(factureId, rappelId);
      this.active.rappels = this.active.rappels.filter((r) => r.id !== rappelId);
    },
  },
});
