import Api from "/src/http/Request";

export default {
  getExercices(exerciceComptableId) {
    return Api.api().get("/exercices", {
      params: { exercice_comptable_id: exerciceComptableId },
    });
  },
  getAbsences(exerciceComptableId) {
    return Api.api().get("/exercices-absences/" + exerciceComptableId);
  },
  getExercice(exerciceId) {
    return Api.api().get("/exercices/" + exerciceId);
  },
  getSapeurs(exerciceId) {
    return Api.api().get("/exercices/" + exerciceId + "/sapeurs");
  },
  getSms(exerciceId) {
    return Api.api().get("/exercices/" + exerciceId + "/sms");
  },
  createExercice(exerciceData) {
    return Api.api().post("/exercices", exerciceData);
  },
  // Import groupé, en tout ou rien : une seule requête plutôt qu'un POST par exercice.
  importExercices(exerciceComptableId, exercices) {
    return Api.api().post("/exercices/import", {
      exercice_comptable_id: exerciceComptableId,
      exercices,
    });
  },
  deleteExercice(exerciceId) {
    return Api.api().delete("/exercices/" + exerciceId);
  },
  cancelExercice(exerciceId) {
    return Api.api().post("/exercices/" + exerciceId + "/annuler");
  },
  reactivateExercice(exerciceId) {
    return Api.api().post("/exercices/" + exerciceId + "/reactiver");
  },
  validerExercice(exerciceId) {
    return Api.api().post("/exercices/" + exerciceId + "/valider");
  },
  devaliderExercice(exerciceId) {
    return Api.api().post("/exercices/" + exerciceId + "/devalider");
  },
  dupliquerExercice(exerciceId, data) {
    return Api.api().post("/exercices/" + exerciceId + "/dupliquer", data);
  },
  saveExercice(exerciceId, exerciceData) {
    return Api.api().put("/exercices/" + exerciceId, exerciceData);
  },
  addSapeurs(exercieId, sapeursData) {
    return Api.api().post("/exercices/" + exercieId + "/sapeurs", sapeursData);
  },
  removeSapeurs(exercieId, sapeursIds) {
    return Api.api().delete("/exercices/" + exercieId + "/sapeurs", {
      data: sapeursIds,
    });
  },
  updateConvocations(exerciceId, data) {
    return Api.api().put("/exercices/" + exerciceId + "/convocations", data);
  },
  // Nouvelle API
  editPresence(presenceId, presence) {
    const form = new FormData();
    Object.entries(presence).forEach(([k, v]) => form.append(k, v));
    return Api.api().post("/exercices/presence/" + presenceId, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  createMonExcuse(exerciceId, excuse, sisKey = null) {
    const form = new FormData();
    Object.entries(excuse).forEach(([k, v]) => form.append(k, v));
    return Api.api().post("/mes-excuses/" + exerciceId, form, {
      headers: {
        "Content-Type": "multipart/form-data",
        ...(sisKey === null ? {} : { "Sis-Key": sisKey }),
      },
    });
  },
  removeMonExcuse(exerciceId, sisKey = null) {
    return Api.api().delete("/mes-excuses/" + exerciceId, {
      headers: sisKey === null ? {} : { "Sis-Key": sisKey },
    });
  },
  removeExcuse(exerciceId, sapeurId) {
    return Api.api().delete("/exercices/" + exerciceId + "/excuses/" + sapeurId);
  },
  downloadMonExcuseJustificatif(exerciceId, filename, sisKey = null) {
    return Api.apiFileDownload(filename).get(`/mes-excuses/${exerciceId}/justificatif`, {
      headers: sisKey === null ? {} : { "Sis-Key": sisKey },
    });
  },
  downloadExcuseJustificatif(exerciceId, sapeurId, filename) {
    return Api.apiFileDownload(filename).get(
      `exercices/${exerciceId}/excuses/${sapeurId}/justificatif`,
    );
  },
  downloadListPresence(exerciceId, filename) {
    return Api.apiFileDownload(filename).get(`/exercices/${exerciceId}/liste-presence`);
  },
  downloadListAppel(exerciceId, filename) {
    return Api.apiFileDownload(filename).get(`/exercices/${exerciceId}/liste-appel`);
  },
};
