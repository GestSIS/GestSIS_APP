import Api from "/src/http/Request";

// Préparation de la facture d'une intervention
export default {
  getPreparation(interventionId) {
    return Api.api().get(`/interventions/${interventionId}/facturation`);
  },
  addPreparation(interventionId) {
    return Api.api().post(`/interventions/${interventionId}/facturation`);
  },
  updatePreparation(interventionId, preparation) {
    return Api.api().put(`/interventions/${interventionId}/facturation`, preparation);
  },
  getLignes(interventionId) {
    return Api.api().get(`/interventions/${interventionId}/facturation/lignes`);
  },
  updateVehicule(interventionId, vehicule) {
    return Api.api().put(
      `/interventions/${interventionId}/facturation/vehicules/${vehicule.id}`,
      vehicule,
    );
  },
  updateMateriel(interventionId, materiel) {
    return Api.api().put(
      `/interventions/${interventionId}/facturation/materiels/${materiel.id}`,
      materiel,
    );
  },
  updateTravail(interventionId, travail) {
    return Api.api().put(
      `/interventions/${interventionId}/facturation/travaux/${travail.id}`,
      travail,
    );
  },
  addPositions(interventionId, positions) {
    return Api.api().post(`/interventions/${interventionId}/facturation-positions`, { positions });
  },
  updatePosition(interventionId, position) {
    return Api.api().put(
      `/interventions/${interventionId}/facturation-positions/${position.id}`,
      position,
    );
  },
  removePosition(interventionId, positionId) {
    return Api.api().delete(`/interventions/${interventionId}/facturation-positions/${positionId}`);
  },
  addJustificatif(interventionId, positionId, file) {
    const form = new FormData();
    form.append("justificatif_file", file);
    return Api.api().post(
      `/interventions/${interventionId}/facturation-positions/${positionId}/justificatif`,
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
  },
  removeJustificatif(interventionId, positionId) {
    return Api.api().delete(
      `/interventions/${interventionId}/facturation-positions/${positionId}/justificatif`,
    );
  },
  downloadJustificatif(interventionId, positionId, filename) {
    return Api.apiFileDownload(filename).get(
      `/interventions/${interventionId}/facturation-positions/${positionId}/justificatif`,
    );
  },
  downloadApercu(interventionId, filename) {
    return Api.apiFileDownload(filename).get(`/interventions/${interventionId}/facturation/apercu`);
  },
  emettre(interventionId, dateEmission) {
    return Api.api().post(`/interventions/${interventionId}/facturation/emission`, {
      date_emission: dateEmission,
    });
  },
};
