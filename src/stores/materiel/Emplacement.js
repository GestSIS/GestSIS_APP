import EmplacementService from "../../services/materiel/EmplacementService.js";
import { defineStore } from "pinia";

export const useEmplacementStore = defineStore("emplacement", {
  state: () => ({
    liste: [],
  }),
  // L'API renvoie les emplacements dans l'ordre d'affichage. Chaque changement peut en renuméroter
  // d'autres : la liste est alors rechargée.
  actions: {
    async fetchEmplacements() {
      this.liste = await EmplacementService.getEmplacements();
    },
    async addEmplacement(emplacement) {
      const data = await EmplacementService.addEmplacement(emplacement);
      await this.fetchEmplacements();
      return data;
    },
    async updateEmplacement(emplacement) {
      const data = await EmplacementService.updateEmplacement(emplacement);
      await this.fetchEmplacements();
      return data;
    },
    async moveEmplacement(emplacementId, tri) {
      this.liste = await EmplacementService.moveEmplacement(emplacementId, tri);
    },
    async removeEmplacement(emplacementId) {
      await EmplacementService.removeEmplacement(emplacementId);
      await this.fetchEmplacements();
    },
    async dupliquerEnfants(emplacementId, cibleId) {
      const data = await EmplacementService.dupliquerEnfants(emplacementId, cibleId);
      await this.fetchEmplacements();
      return data;
    },
  },
});
