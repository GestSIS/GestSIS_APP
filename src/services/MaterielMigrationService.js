import Api from "/src/http/Request";

// Temporaire : disparaît avec l'ancien matériel d'intervention
export default {
  getMigration() {
    return Api.api().get("/materiels/migration");
  },
  migrer(materielId, cible) {
    return Api.api().post(`/materiels/${materielId}/migrer`, cible);
  },
  migrerVersVehicule(materielId, cible) {
    return Api.api().post(`/materiels/${materielId}/migrer-vehicule`, cible);
  },
  supprimer(materielId) {
    return Api.api().delete(`/materiels/${materielId}`);
  },
  supprimerLignes(materielId) {
    return Api.api().delete(`/materiels/${materielId}/lignes`);
  },
};
