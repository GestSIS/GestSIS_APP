import Api from "/src/http/Request";

export default {
  getEmplacements() {
    return Api.api().get("/emplacements");
  },
  addEmplacement(emplacement) {
    return Api.api().post("/emplacements", emplacement);
  },
  updateEmplacement(emplacement) {
    return Api.api().put(`/emplacements/${emplacement.id}`, emplacement);
  },
  moveEmplacement(emplacementId, tri) {
    return Api.api().put(`/emplacements/${emplacementId}/tri`, { tri });
  },
  removeEmplacement(emplacementId) {
    return Api.api().delete(`/emplacements/${emplacementId}`);
  },
  dupliquerEnfants(emplacementId, cibleId) {
    return Api.api().post(`/emplacements/${emplacementId}/dupliquer-enfants`, {
      cible_id: cibleId,
    });
  },
};
