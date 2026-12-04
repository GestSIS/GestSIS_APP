import { defineStore } from "pinia";
import SmsService from "../../services/SmsService.js";
import { useExerciceStore } from "../exercice/Exercice.js";

export const useSmsStore = defineStore("sms", {
  state: () => ({
    liste: [],
  }),
  actions: {
    async fetchSms(exerciceComptableId) {
      const data = await SmsService.getSms(exerciceComptableId);
      this.liste = data;
      return data;
    },
    async cancelSms(smsId, numeroIds = null) {
      const sms = await SmsService.cancelSms(smsId, numeroIds);
      const exerciceStore = useExerciceStore();
      // La liste peut venir de la page SMS ou de l'onglet SMS d'un exercice
      for (const liste of [this.liste, exerciceStore.active.sms ?? []]) {
        const index = liste.findIndex((s) => s.id === sms.id);
        if (index !== -1) liste[index] = { ...liste[index], sms_numeros: sms.sms_numeros };
      }
      return sms;
    },
  },
});
