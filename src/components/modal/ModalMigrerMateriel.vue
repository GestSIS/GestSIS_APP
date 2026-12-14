<script setup>
import { computed, reactive, ref } from "vue";
import { Select } from "vue3-select-component";
import CreationCategorie from "../materiel/CreationCategorie.vue";
import SelectCategorie from "../materiel/SelectCategorie.vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useMaterielMigrationStore } from "../../stores/intervention/MaterielMigration.js";
import { useVehiculeStore } from "../../stores/intervention/Vehicule.js";
import { useSubmit } from "../../composables/useSubmit.js";

const UNITE_HEURE = 2;
const UNITE_KM = 4;

// data : élément de useMaterielMigrationStore().materiels
const { data } = defineProps({
  data: {
    type: Object,
    required: true,
  },
});

const migrationStore = useMaterielMigrationStore();
const vehiculeStore = useVehiculeStore();

await vehiculeStore.fetchVehicules();

const { errors, isSubmitting, submit } = useSubmit();
const form = reactive({
  cible: "type",
  // Un matériel en heures peut en réalité compter des éléments : le choix est à faire
  champ_materiel: data.type_unite_id === UNITE_HEURE ? undefined : "quantite",
  materiel_type_id: null,
  nouveau_type: {
    designation: data.designation,
    materiel_categorie_id: null,
  },
  vehicule_id: null,
  // Sans unité en heures ou en km, rien n'est présélectionné : le choix est à faire
  champ: { [UNITE_HEURE]: "heures_engagement", [UNITE_KM]: "km" }[data.type_unite_id],
});

const creationCategorie = ref(false);
const selectCreatedCategorie = (id) => {
  form.nouveau_type.materiel_categorie_id = id;
  creationCategorie.value = false;
};

const cibles = [
  { value: "type", label: "Type existant" },
  { value: "nouveau_type", label: "Nouveau type" },
  { value: "vehicule", label: "Véhicule" },
];

const types = computed(() =>
  migrationStore.types.map((t) => ({
    value: t.id,
    label: `${t.designation}${t.categorie ? ` (${t.categorie})` : ""}, ${t.unite}`,
  })),
);

const libelleVehicule = (v) => `${v.designation}${v.supprime_le ? " (supprimé)" : ""}`;
const champsMateriel = [
  { value: "quantite", label: "Un nombre d'éléments" },
  {
    value: "heures_utilisation",
    label: "Des heures d'utilisation (la quantité est mise à 1 par intervention)",
  },
];
const champs = [
  { value: "heures_engagement", label: "Heures d'engagement" },
  { value: "km", label: "Km" },
  { value: null, label: "Ne pas conserver les quantités, seulement l'engagement" },
];

const { closeModal } = useModalStore();

const migrer = () =>
  ({
    type: () =>
      migrationStore.migrer(data.id, {
        materiel_type_id: form.materiel_type_id,
        champ: form.champ_materiel,
      }),
    nouveau_type: () =>
      migrationStore.migrer(data.id, {
        nouveau_type: form.nouveau_type,
        champ: form.champ_materiel,
      }),
    vehicule: () =>
      migrationStore.migrerVersVehicule(data.id, {
        vehicule_id: form.vehicule_id,
        champ: form.champ,
      }),
  })[form.cible]();

const save = async () => {
  const { ok } = await submit(migrer, "Erreur lors de la migration", "Matériel migré.");
  if (ok) {
    closeModal();
  }
};
</script>

<template>
  <form @submit.prevent="save">
    <div class="modal-header">
      <h5 class="modal-title">Migrer un matériel</h5>
      <button aria-label="Fermer" type="button" class="btn-close" @click="closeModal()"></button>
    </div>
    <div class="modal-body">
      <p>
        <strong>{{ data.designation }}</strong>
        <br />
        Unité : {{ data.unite }}, lignes à migrer : {{ data.nb_lignes }}
      </p>
      <base-radio
        v-model="form.cible"
        button-style
        size="sm"
        label="Migrer vers"
        class="mb-3"
        :options="cibles"
      />

      <div v-if="form.cible === 'type'" class="mb-3">
        <label>Type de matériel</label>
        <Select
          v-model="form.materiel_type_id"
          :options="types"
          placeholder="Sélectionnez un type de matériel"
        >
          <template #no-options>Aucun type correspondant</template>
        </Select>
        <div v-if="errors['materiel_type_id']" class="invalid-feedback d-block">
          {{ errors["materiel_type_id"][0] }}
        </div>
      </div>

      <template v-else-if="form.cible === 'nouveau_type'">
        <base-input
          v-model="form.nouveau_type.designation"
          label="Désignation"
          required
          :error="errors['nouveau_type.designation']"
          class="mb-3"
        />
        <creation-categorie
          v-if="creationCategorie"
          class="mb-3"
          @created="selectCreatedCategorie"
          @cancel="creationCategorie = false"
        />
        <div v-else class="mb-3">
          <select-categorie
            v-model="form.nouveau_type.materiel_categorie_id"
            label="Catégorie"
            :error="errors['nouveau_type.materiel_categorie_id']"
          />
          <button type="button" class="btn btn-sm btn-link px-0" @click="creationCategorie = true">
            <font-awesome-icon :icon="['fas', 'plus']" />
            Nouvelle catégorie
          </button>
        </div>
      </template>

      <template v-else>
        <base-select
          v-model="form.vehicule_id"
          label="Véhicule"
          :options="vehiculeStore.liste"
          :formatter="libelleVehicule"
          required
          :error="errors['vehicule_id']"
          class="mb-3"
        />
        <base-radio
          v-model="form.champ"
          label="Reporter les quantités dans"
          :options="champs"
          required
          class="mb-3"
        />
      </template>

      <base-radio
        v-if="form.cible !== 'vehicule'"
        v-model="form.champ_materiel"
        label="Les quantités du matériel sont"
        :options="champsMateriel"
        required
        class="mb-3"
      />

      <p class="text-danger mb-0">Cette action est définitive.</p>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-secondary" @click="closeModal()">Fermer</button>
      <!-- Désactivé pendant la création d'une catégorie : Entrée ne doit pas lancer la migration -->
      <button
        :disabled="isSubmitting || (form.cible === 'nouveau_type' && creationCategorie)"
        type="submit"
        class="btn btn-primary"
      >
        Migrer
      </button>
    </div>
  </form>
</template>
