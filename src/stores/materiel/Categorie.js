import MaterielCategorieService from "../../services/materiel/CategorieService.js";
import { defineStore } from "pinia";

export const useMaterielCategorieStore = defineStore("materielCategorie", {
  state: () => ({
    liste: [],
  }),
  // L'API renvoie les catégories dans l'ordre d'affichage. Chaque changement peut en renuméroter
  // d'autres : la liste est alors rechargée.
  actions: {
    async fetchMaterielCategories(force = false) {
      if (this.liste.length > 0 && !force) {
        return;
      }
      this.liste = await MaterielCategorieService.getCategories();
    },
    async addMaterielCategorie(categorie) {
      const data = await MaterielCategorieService.addCategorie(categorie);
      await this.fetchMaterielCategories(true);
      return data;
    },
    async updateMaterielCategorie(categorie) {
      const data = await MaterielCategorieService.updateCategorie(categorie);
      await this.fetchMaterielCategories(true);
      return data;
    },
    async moveMaterielCategorie(categorieId, tri) {
      this.liste = await MaterielCategorieService.moveCategorie(categorieId, tri);
    },
    async removeMaterielCategorie(categorieId) {
      const data = await MaterielCategorieService.removeCategorie(categorieId);
      await this.fetchMaterielCategories(true);
      return data;
    },
  },
});
