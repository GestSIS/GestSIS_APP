import { defineStore } from "pinia";
import MaterielMigrationService from "../../services/MaterielMigrationService.js";

// Temporaire : disparaît avec l'ancien matériel d'intervention
export const useMaterielMigrationStore = defineStore("materielMigration", {
  state: () => ({
    materiels: [],
    types: [],
  }),
  actions: {
    async fetchMigration() {
      const { materiels, types } = await MaterielMigrationService.getMigration();
      this.materiels = materiels;
      this.types = types;
    },
    async migrer(materielId, cible) {
      await MaterielMigrationService.migrer(materielId, cible);
      await this.fetchMigration();
    },
    async migrerVersVehicule(materielId, cible) {
      await MaterielMigrationService.migrerVersVehicule(materielId, cible);
      await this.fetchMigration();
    },
    async supprimer(materielId) {
      await MaterielMigrationService.supprimer(materielId);
      await this.fetchMigration();
    },
    async supprimerLignes(materielId) {
      await MaterielMigrationService.supprimerLignes(materielId);
      await this.fetchMigration();
    },
  },
});
