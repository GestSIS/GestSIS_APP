import Api from "/src/http/Request";

export default {
  getSms(exerciceComptableId) {
    return Api.api().get("/sms/" + exerciceComptableId);
  },
  cancelSms(smsId, numeroIds = null) {
    return Api.api().post(`/aspsms/${smsId}/cancel`, numeroIds ? { numero_ids: numeroIds } : {});
  },
};
