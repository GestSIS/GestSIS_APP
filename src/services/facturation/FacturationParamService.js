import Api from "/src/http/Request";

export default {
  getParams() {
    return Api.api().get("/facturation-param");
  },
  updateParams(params) {
    return Api.api().post("/facturation-param", params);
  },
};
