import Api from "/src/http/Request";

export default {
  getGrilles() {
    return Api.api().get("/tarif-grilles");
  },
  addGrille(grille) {
    return Api.api().post("/tarif-grilles", grille);
  },
  updateGrille(grille) {
    return Api.api().put(`/tarif-grilles/${grille.id}`, grille);
  },
  dupliquerGrille(grilleId, designation) {
    return Api.api().post(`/tarif-grilles/${grilleId}/dupliquer`, { designation });
  },
  removeGrille(grilleId) {
    return Api.api().delete(`/tarif-grilles/${grilleId}`);
  },
  addTarif(grilleId, tarif) {
    return Api.api().post(`/tarif-grilles/${grilleId}/tarifs`, tarif);
  },
  updateTarif(grilleId, tarif) {
    return Api.api().put(`/tarif-grilles/${grilleId}/tarifs/${tarif.id}`, tarif);
  },
  moveTarif(grilleId, tarifId, tri) {
    return Api.api().put(`/tarif-grilles/${grilleId}/tarifs/${tarifId}/tri`, { tri });
  },
  removeTarif(grilleId, tarifId) {
    return Api.api().delete(`/tarif-grilles/${grilleId}/tarifs/${tarifId}`);
  },
};
