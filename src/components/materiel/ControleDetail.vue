<script setup>
import { computed, ref, watch } from "vue";
import { useControleStore } from "../../stores/materiel/Controle.js";
import { useModalStore } from "../../stores/common/Modal.js";
import ParametreTachesControle from "../parametres/ParametreTachesControle.vue";

const { id } = defineProps({
  id: { type: String, required: true },
});

const controleStore = useControleStore();
await controleStore.fetchControles();

const controle = computed(() => controleStore.liste.find((c) => c.id === parseInt(id)));

const recurrenceTypeLabel = (type) => (type === "PERIODIQUE" ? "Périodique" : "Non périodique");

const recurrenceLabel = (c) => {
  if (c.recurrence_type === "PERIODIQUE") {
    const preavis = c.duree_preavis ? ` (préavis ${c.duree_preavis} mois)` : "";
    return `Tous les ${c.recurrence_value} mois${preavis}`;
  }
  if (c.nb_execution_max) {
    const preavis = c.nb_execution_preavis ? ` (préavis dès ${c.nb_execution_preavis})` : "";
    return `Max ${c.nb_execution_max} exécutions${preavis}`;
  }
  return "";
};

// Une longue liste de tâches repousserait le reste de la fiche : elle est repliée
// sur un résumé, sauf pour un contrôle court.
const NB_TACHES_DEPLIEES = 3;
const tachesOuvertes = ref(false);
watch(
  () => id,
  () => {
    tachesOuvertes.value = (controle.value?.taches.length ?? 0) <= NB_TACHES_DEPLIEES;
  },
  { immediate: true },
);

const resumeTaches = computed(() => {
  const taches = controle.value?.taches ?? [];
  const nombre = (type) => taches.filter((t) => t.type === type).length;
  const mesures = nombre("NUMERIC");
  const composants = nombre("COMPOSANT");
  return [
    mesures > 0 && `${mesures} ${mesures > 1 ? "mesures" : "mesure"}`,
    nombre("BOOLEAN") > 0 && `${nombre("BOOLEAN")} OK / KO`,
    composants > 0 && `${composants} ${composants > 1 ? "composants" : "composant"}`,
  ]
    .filter(Boolean)
    .join(" · ");
});

const { showModal } = useModalStore();
const editControle = () =>
  showModal({ component: "ModalControle", data: { ...controle.value }, size: 2 });
</script>

<template>
  <!-- Le contrôle peut avoir disparu depuis que l'URL a été ouverte (lien
       direct, favori, suppression depuis les paramètres) : sans cette garde,
       le rendu échoue sur un contrôle introuvable. -->
  <div v-if="!controle" class="alert theme-warning mb-0">
    <div class="flex-grow-1">Ce contrôle n'existe pas ou n'existe plus.</div>
  </div>
  <div v-else class="row">
    <div class="col-12">
      <base-card title="Détails du contrôle">
        <template #header>
          <button
            aria-label="Modifier"
            type="button"
            class="btn-solid theme-primary btn-sm"
            @click="editControle"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
        </template>
        <template #body>
          <table class="table mb-0">
            <tr>
              <th class="col-3">Nom</th>
              <td>{{ controle.nom }}</td>
            </tr>
            <tr>
              <th>Description</th>
              <td>{{ controle.description || "-" }}</td>
            </tr>
            <tr>
              <th>Récurrence</th>
              <td>
                <span class="badge theme-primary me-3">{{
                  recurrenceTypeLabel(controle.recurrence_type)
                }}</span>
                {{ recurrenceLabel(controle) }}
              </td>
            </tr>
            <tr>
              <th>Responsable</th>
              <td>
                <span v-if="controle.externe" class="badge theme-warning me-3">Externe</span>
                {{ controle.reparateur || "-" }}
              </td>
            </tr>
            <tr>
              <th>Types de matériel concernés</th>
              <td>
                <div class="d-flex flex-wrap gap-2">
                  <router-link
                    v-for="mt in controle.materiel_types"
                    :key="mt.id"
                    :to="{ name: 'materiel-par-type-details', params: { id: mt.materiel_type_id } }"
                    class="chip theme-secondary"
                  >
                    {{ mt.materiel_type.designation }}
                    <font-awesome-icon :icon="['fas', 'up-right-from-square']" />
                  </router-link>
                </div>
              </td>
            </tr>
          </table>
        </template>
      </base-card>
    </div>
    <div class="col-12">
      <base-card>
        <template #title>
          <button
            type="button"
            class="btn-link p-0 fg-reset text-decoration-none fs-lg"
            :aria-expanded="tachesOuvertes"
            @click="tachesOuvertes = !tachesOuvertes"
          >
            <font-awesome-icon
              :icon="['fas', tachesOuvertes ? 'angle-down' : 'angle-right']"
              class="me-3"
            />
            Tâches ({{ controle.taches.length }})
          </button>
          <span v-if="!tachesOuvertes" class="fg-secondary small ms-5 fw-normal">
            {{ resumeTaches }}
          </span>
        </template>
        <template v-if="tachesOuvertes" #body-table>
          <parametre-taches-controle :controle="controle" />
        </template>
      </base-card>
    </div>
  </div>
</template>
