import { defineStore } from "pinia";
import MaterielService from "../../services/MaterielService.js";

// Types de matériel disponibles en intervention
export const useMaterielStore = defineStore("materiel", {
  state: () => ({
    liste: [],
  }),
  actions: {
    async fetchMateriels() {
      this.liste = await MaterielService.getMateriels();
    },
  },
});
