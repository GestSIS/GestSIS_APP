import Api from "/src/http/Request";

// Les étapes (comptabilisation, paiement, annulation) renvoient la facture complète à jour
export default {
  // Factures de l'exercice, et celles des autres exercices encore à traiter
  getFactures(exerciceComptableId) {
    return Api.api().get("/factures", {
      params: { exercice_comptable_id: exerciceComptableId },
    });
  },
  getFacture(factureId) {
    return Api.api().get(`/factures/${factureId}`);
  },
  removeFacture(factureId) {
    return Api.api().delete(`/factures/${factureId}`);
  },
  downloadFacture(factureId, filename) {
    return Api.apiFileDownload(filename).get(`/factures/${factureId}/print`);
  },
  comptabiliser(factureId, date) {
    return Api.api().post(`/factures/${factureId}/comptabilisation`, { date });
  },
  annulerComptabilisation(factureId) {
    return Api.api().delete(`/factures/${factureId}/comptabilisation`);
  },
  payer(factureId, paiement) {
    return Api.api().post(`/factures/${factureId}/paiement`, paiement);
  },
  annulerPaiement(factureId) {
    return Api.api().delete(`/factures/${factureId}/paiement`);
  },
  comptabiliserPaiement(factureId, date) {
    return Api.api().post(`/factures/${factureId}/comptabilisation-paiement`, { date });
  },
  annulerComptabilisationPaiement(factureId) {
    return Api.api().delete(`/factures/${factureId}/comptabilisation-paiement`);
  },
  annuler(factureId, date) {
    return Api.api().post(`/factures/${factureId}/annulation`, { date });
  },
  retablir(factureId) {
    return Api.api().delete(`/factures/${factureId}/annulation`);
  },
  addRappel(factureId, rappel) {
    return Api.api().post(`/factures/${factureId}/rappels`, rappel);
  },
  removeRappel(factureId, rappelId) {
    return Api.api().delete(`/factures/${factureId}/rappels/${rappelId}`);
  },
  downloadRappel(factureId, rappelId, filename) {
    return Api.apiFileDownload(filename).get(`/factures/${factureId}/rappels/${rappelId}/print`);
  },
};
