<script setup>
import { computed, reactive, ref } from "vue";
import { useCompteStore } from "../../stores/comptabilite/Compte.js";
import { useEcritureCategorieStore } from "../../stores/comptabilite/EcritureCategorie.js";
import { useImputationStore } from "../../stores/comptabilite/Imputation.js";
import { usePhaseTypeStore } from "../../stores/intervention/PhaseType.js";
import { useModalStore } from "../../stores/common/Modal.js";

const imputationTypeOptions = [
  { value: "tarif-min", label: "Tarif min" },
  { value: "taux", label: "Taux week-end et taux nuit" },
];

const { data } = defineProps({
  data: {
    type: Object,
    default: () => {},
  },
});

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  phase_id: 0,
  par_fonction: 0,
  tarif_pro_rata: true,
  tarif_min_pro_rata: false,
  taux_nuit: 1,
  taux_weekend: 1,
  ...data,
  debut: data?.debut?.slice(0, 5),
  fin: data?.fin?.slice(0, 5),
});

const imputationType = ref(form.taux_nuit || form.taux_weekend ? "taux" : "tarif-min");
import { useUniteStore } from "../../stores/common/Unite.js";
import { useSubmit } from "../../composables/useSubmit.js";

const compteStore = useCompteStore();
const ecritureCategorieStore = useEcritureCategorieStore();
const imputationStore = useImputationStore();
const uniteStore = useUniteStore();
const phaseTypeStore = usePhaseTypeStore();

const comptes = computed(() => compteStore.liste);
const unites = computed(() => uniteStore.liste);
const categories = computed(() => ecritureCategorieStore.liste);
const phases = computed(() => phaseTypeStore.liste);

const { closeModal } = useModalStore();

const save = async () => {
  if (imputationType.value == "taux") {
    form.type_unite_id = 2; // Par heure
    form.tarif_pro_rata = null;
    form.tarif_min = null;
    form.tarif_min_pour = null;
    form.phase_id = null;

    if (!form.taux_nuit || !form.taux_weekend || form.taux_nuit <= 0 || form.taux_weekend <= 0) {
      errors.value = {
        taux_nuit: !form.taux_nuit || form.taux_nuit <= 0 ? "invalide" : null,
        taux_weekend: !form.taux_weekend || form.taux_weekend <= 0 ? "invalide" : null,
      };
      return;
    }
  } else {
    form.taux_nuit = null;
    form.taux_weekend = null;
    form.debut = null;
    form.fin = null;
  }

  const { ok } = await submit(() =>
    ((form.id || 0) === 0
      ? imputationStore.addIndemniteIntervention
      : imputationStore.updateIndemniteIntervention)(form),
  );
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <div>
    <div class="modal-header">
      <h5 class="modal-title">
        {{ form.id ? "Modifier" : "Ajouter" }} une indemnité pour intervention
      </h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <base-input
        v-model="form.designation"
        label="Désignation"
        :error="errors['designation']"
        class="mb-3"
      />
      <div class="row mb-3">
        <div :class="imputationType != 'taux' ? 'col-9' : 'col-12'">
          <base-input v-model="form.tarif" label="Tarif" :error="errors['tarif']" />
        </div>
        <div :class="imputationType != 'taux' ? 'col-3' : 'd-none'">
          <label for="pro-rata">Pro-rata</label>
          <font-awesome-icon
            v-tooltip.bottom="
              'A cocher si le nombre d\'heures effectives doit être arrondi à l\'heure pleine précédente.'
            "
            class="ms-1"
            :icon="['far', 'question-circle']"
          />
          <div class="col-6">
            <base-checkbox v-model="form.tarif_pro_rata" id="pro-rata" class="text-center" />
          </div>
        </div>
      </div>
      <div class="mb-3">
        <label class="form-label d-block">Type d'imputation</label>
        <base-radio
          v-model="imputationType"
          button-style
          size="sm"
          label="Type d'imputation"
          :options="imputationTypeOptions"
        />
      </div>
      <div class="container-fluid">
        <div v-if="imputationType != 'taux'" class="row">
          <div class="col-3">
            <base-input
              v-model="form.tarif_min"
              label="Tarif min"
              :error="errors['tarif_min']"
              class="mb-3"
            />
          </div>
          <div class="col-2">
            <base-input
              v-model="form.tarif_min_pour"
              label="Pour"
              :error="errors['tarif_min_pour']"
              class="mb-3"
            />
          </div>
          <div class="col-4">
            <base-select
              class="mb-3"
              v-model="form.type_unite_id"
              :error="errors['type_unite_id']"
              label="Unité"
              display-key="unite"
              :options="unites"
            />
          </div>
          <div class="mb-3 col-3">
            <label for="min-pro-rata">Pro-rata</label>
            <font-awesome-icon
              v-tooltip.bottom="
                'A cocher si le montant du tarif min doit être calculé au pro-rata du nombre d\'heures effectuées.'
              "
              class="ms-1"
              :icon="['far', 'question-circle']"
            />
            <div class="col-6">
              <base-checkbox
                v-model="form.tarif_min_pro_rata"
                id="min-pro-rata"
                class="text-center"
              />
            </div>
          </div>
          <div class="col-12">
            <base-select
              class="mb-3"
              v-model="form.phase_id"
              :error="errors['phase_id']"
              label="Tarif min pour phase"
              base-option="toutes les phases"
              :base-value="null"
              :options="phases"
              :formatter="(p) => 'uniquement phase ' + p.designation"
            />
          </div>
        </div>
        <div v-if="imputationType == 'taux'" class="row">
          <div class="col-6">
            <base-input
              v-model="form.taux_nuit"
              label="Taux nuit"
              :error="errors['taux_nuit']"
              class="mb-3"
            />
          </div>
          <div class="col-6">
            <base-input
              v-model="form.taux_weekend"
              label="Taux weekend"
              :error="errors['taux_weekend']"
              class="mb-3"
            />
          </div>
          <div class="col-6">
            <base-input
              v-model="form.debut"
              label="Début nuit"
              type="time"
              :error="errors['debut']"
              class="mb-3"
            />
          </div>
          <div class="col-6">
            <base-input
              v-model="form.fin"
              label="Fin nuit"
              type="time"
              :error="errors['fin']"
              class="mb-3"
            />
          </div>
        </div>
      </div>
      <base-select
        class="mb-3"
        v-model="form.compte_id"
        :error="errors['compte_id']"
        label="Compte"
        :options="comptes"
      />
      <base-select
        class="mb-3"
        v-model="form.ecriture_categorie_id"
        :error="errors['ecriture_categorie_id']"
        label="Catégorie comptable"
        :options="categories"
      />
      <base-select
        v-model="form.type"
        class="mb-3"
        :error="errors['type']"
        label="Type comptable"
        :options="[
          { id: 1, designation: 'Solde' },
          { id: 2, designation: 'Indemnite' },
        ]"
      />
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <button :disabled="isSubmitting" type="button" class="btn btn-primary" @click="save()">
        {{ form.id ? "Modifier" : "Ajouter" }}
      </button>
    </div>
  </div>
</template>
