import { defineStore } from "pinia";
import TarifGrilleService from "../../services/facturation/TarifGrilleService.js";

export const useTarifGrilleStore = defineStore("tarifGrille", {
  state: () => ({
    // Grilles avec leurs tarifs, et les composantes (prix par unité) de chaque tarif
    liste: [],
  }),
  actions: {
    async fetchGrilles() {
      if (this.liste.length > 0) {
        return;
      }
      this.liste = await TarifGrilleService.getGrilles();
    },
    async addGrille(grille) {
      const data = await TarifGrilleService.addGrille(grille);
      this.liste = [...this.liste, data];
      return data;
    },
    async updateGrille(grille) {
      const data = await TarifGrilleService.updateGrille(grille);
      this.liste = this.liste.map((g) => (g.id === data.id ? data : g));
      return data;
    },
    async dupliquerGrille(grilleId, designation) {
      const data = await TarifGrilleService.dupliquerGrille(grilleId, designation);
      this.liste = [...this.liste, data];
      return data;
    },
    async removeGrille(grilleId) {
      await TarifGrilleService.removeGrille(grilleId);
      this.liste = this.liste.filter((g) => g.id !== grilleId);
    },
    async addTarif(grilleId, tarif) {
      const data = await TarifGrilleService.addTarif(grilleId, tarif);
      const grille = this.liste.find((g) => g.id === grilleId);
      grille.tarifs = [...grille.tarifs, data];
      return data;
    },
    async updateTarif(grilleId, tarif) {
      const data = await TarifGrilleService.updateTarif(grilleId, tarif);
      const grille = this.liste.find((g) => g.id === grilleId);
      grille.tarifs = grille.tarifs.map((t) => (t.id === data.id ? data : t));
      return data;
    },
    // L'API renvoie tous les tarifs de la grille, car d'autres sont décalés
    async moveTarif(grilleId, tarifId, tri) {
      const tarifs = await TarifGrilleService.moveTarif(grilleId, tarifId, tri);
      this.liste.find((g) => g.id === grilleId).tarifs = tarifs;
    },
    async removeTarif(grilleId, tarifId) {
      await TarifGrilleService.removeTarif(grilleId, tarifId);
      const grille = this.liste.find((g) => g.id === grilleId);
      grille.tarifs = grille.tarifs.filter((t) => t.id !== tarifId);
    },
  },
});
