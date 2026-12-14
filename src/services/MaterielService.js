import Api from "/src/http/Request";

export default {
  // Types de matériel disponibles en intervention
  getMateriels() {
    return Api.api().get("/materiel-types-intervention");
  },
};
