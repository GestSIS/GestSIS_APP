import { defineStore } from "pinia";
import InterventionService from "../../services/InterventionService.js";
import TravailService from "../../services/TravailService.js";
import InterventionFacturationService from "../../services/facturation/InterventionFacturationService.js";

// Facturation de l'intervention affichée : préparation, puis facture une fois émise
export const useInterventionFacturationStore = defineStore("interventionFacturation", {
  state: () => ({
    interventionId: null,
    // null tant que la préparation n'est pas commencée
    preparation: null,
    // null tant que la facture n'est pas émise
    facture: null,
    // Lignes et montants que donnerait la facture, calculés par l'API
    lignes: [],
    vehicules: [],
    materiels: [],
    travaux: [],
  }),
  actions: {
    async fetchFacturation(interventionId) {
      const [preparation, factures] = await Promise.all([
        InterventionFacturationService.getPreparation(interventionId),
        InterventionService.getFactures(interventionId),
      ]);
      this.preparation = preparation;
      this.facture = factures[0] ?? null;
      if (preparation !== null && this.facture === null) {
        await this.fetchPrestations(interventionId);
      }
      this.interventionId = interventionId;
    },
    // Les tarifs et statuts de facturation sont portés par ces lignes de l'intervention
    async fetchPrestations(interventionId) {
      const [vehicules, materiels, travaux, lignes] = await Promise.all([
        InterventionService.getVehicules(interventionId),
        InterventionService.getMateriels(interventionId),
        TravailService.getTravauxIntervention(interventionId),
        InterventionFacturationService.getLignes(interventionId),
      ]);
      this.vehicules = vehicules;
      this.materiels = materiels;
      this.travaux = travaux;
      this.lignes = lignes;
    },
    async fetchLignes() {
      this.lignes = await InterventionFacturationService.getLignes(this.interventionId);
    },
    async addPreparation() {
      const data = await InterventionFacturationService.addPreparation(this.interventionId);
      await this.fetchPrestations(this.interventionId);
      this.preparation = data;
    },
    // Comme pour les véhicules, le matériel et les travaux : le choix s'affiche tout de suite, et
    // l'ancienne valeur revient si l'enregistrement échoue
    async updatePreparation(changes) {
      const preparation = this.preparation;
      const previous = { ...preparation };
      Object.assign(preparation, changes);
      try {
        await InterventionFacturationService.updatePreparation(this.interventionId, preparation);
      } catch (error) {
        Object.assign(preparation, previous);
        throw error;
      }
      await this.fetchLignes();
    },
    // L'API retire les tarifs des véhicules, du matériel et des travaux. Celui du personnel doit
    // l'être ici, car il n'existe pas dans la nouvelle grille.
    async updateGrille(tarifGrilleId) {
      const data = await InterventionFacturationService.updatePreparation(this.interventionId, {
        ...this.preparation,
        forfait: false,
        tarif_grille_id: tarifGrilleId,
        tarif_personnel_id: null,
        facturation_personnel: null,
      });
      Object.assign(this.preparation, data);
      await this.fetchPrestations(this.interventionId);
    },
    async updateVehicule(vehiculeId, changes) {
      const vehicule = this.vehicules.find((e) => e.id === vehiculeId);
      const previous = { ...vehicule };
      Object.assign(vehicule, changes);
      try {
        await InterventionFacturationService.updateVehicule(this.interventionId, vehicule);
      } catch (error) {
        Object.assign(vehicule, previous);
        throw error;
      }
      await this.fetchLignes();
    },
    async updateMateriel(materielId, changes) {
      const materiel = this.materiels.find((e) => e.id === materielId);
      const previous = { ...materiel };
      Object.assign(materiel, changes);
      try {
        await InterventionFacturationService.updateMateriel(this.interventionId, materiel);
      } catch (error) {
        Object.assign(materiel, previous);
        throw error;
      }
      await this.fetchLignes();
    },
    async updateTravail(travailId, changes) {
      const travail = this.travaux.find((e) => e.id === travailId);
      const previous = { ...travail };
      Object.assign(travail, changes);
      try {
        await InterventionFacturationService.updateTravail(this.interventionId, travail);
      } catch (error) {
        Object.assign(travail, previous);
        throw error;
      }
      await this.fetchLignes();
    },
    async addPositions(positions) {
      const data = await InterventionFacturationService.addPositions(
        this.interventionId,
        positions,
      );
      this.preparation.positions = [...this.preparation.positions, ...data];
      await this.fetchLignes();
      return data;
    },
    async updatePosition(position) {
      const data = await InterventionFacturationService.updatePosition(
        this.interventionId,
        position,
      );
      this.replacePosition(data);
      await this.fetchLignes();
    },
    async removePosition(positionId) {
      await InterventionFacturationService.removePosition(this.interventionId, positionId);
      this.preparation.positions = this.preparation.positions.filter((p) => p.id !== positionId);
      await this.fetchLignes();
    },
    async addJustificatif(positionId, file) {
      this.replacePosition(
        await InterventionFacturationService.addJustificatif(this.interventionId, positionId, file),
      );
    },
    async removeJustificatif(position) {
      await InterventionFacturationService.removeJustificatif(this.interventionId, position.id);
      this.replacePosition({
        ...position,
        justificatif_path: null,
        justificatif_filename: null,
      });
    },
    replacePosition(position) {
      this.preparation.positions = this.preparation.positions.map((p) =>
        p.id === position.id ? position : p,
      );
    },
    downloadApercu(filename) {
      return InterventionFacturationService.downloadApercu(this.interventionId, filename);
    },
    emettre(dateEmission) {
      return InterventionFacturationService.emettre(this.interventionId, dateEmission);
    },
  },
});
