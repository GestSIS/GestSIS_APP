<script setup>
import { ref } from "vue";
import { useModalStore } from "../../stores/common/Modal";

const { data, callback } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
  callback: {
    type: Function,
    default: () => {},
  },
});
const { closeModal } = useModalStore();

const form = ref(data.communes ? data.communes.split(", ") : [""]);

const ajoutCommune = () => form.value.push("");
const supprimerCommune = (commune) => (form.value = form.value.filter((c) => c !== commune));

const save = async () => {
  callback(form.value.join(", "));
  closeModal();
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="dialog-header">
      <h5 class="dialog-title">{{ form.id ? "Modifier" : "Ajouter" }} la liste</h5>
      <button type="button" class="btn-close" aria-label="Fermer" @click="closeModal()"></button>
    </div>
    <div class="dialog-body">
      <div class="mb-5">
        <label>Communes</label>
        <table class="table table-sm">
          <tbody v-for="(commune, index) in form" :key="index">
            <tr>
              <td>
                <input
                  v-model="form[index]"
                  required
                  type="adresse"
                  class="form-control form-control-sm"
                />
              </td>
              <td v-if="form.length > 1">
                <button
                  aria-label="Supprimer"
                  type="button"
                  class="btn-sm btn-outline theme-danger"
                  @click="supprimerCommune(commune)"
                >
                  <font-awesome-icon :icon="['far', 'trash-alt']" />
                </button>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td :colspan="form.length > 1 ? 2 : 1">
                <button
                  aria-label="Ajouter une commune"
                  type="button"
                  class="btn-sm btn-outline theme-primary"
                  @click="ajoutCommune"
                >
                  <font-awesome-icon :icon="['fas', 'plus']" />
                </button>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
    <div class="dialog-footer">
      <button autofocus type="button" class="btn-solid theme-secondary" @click="closeModal(false)">
        Annuler
      </button>
      <button type="submit" class="btn-solid theme-primary">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </form>
</template>
