import { defineStore } from "pinia";
import FacturationParamService from "../../services/facturation/FacturationParamService.js";

export const useFacturationParamStore = defineStore("facturationParam", {
  state: () => ({
    // null tant que le SIS n'a pas configuré la facturation
    params: null,
  }),
  actions: {
    async fetchParams() {
      if (this.params === null) {
        this.params = await FacturationParamService.getParams();
      }
    },
    async updateParams(params) {
      this.params = await FacturationParamService.updateParams(params);
      return this.params;
    },
  },
});
