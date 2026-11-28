<script setup>
import { computed } from "vue";
import { useCouleurStore } from "../../stores/materiel/Couleur";
import { useControleStore } from "../../stores/materiel/Controle.js";
import TagCouleur from "./TagCouleur.vue";
import { indexedData } from "../../tools/index.js";
import { estPerime, libelleSuppression } from "../../tools/materiel.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import permissions from "../../composables/permissions.js";

const {
  loading,
  articles,
  materielType,
  avecEmplacement,
  emplacement,
  controlesApplicables,
  refresh,
} = defineProps({
  loading: {
    type: Boolean,
    default: false,
  },
  hideDownload: {
    type: Boolean,
    default: false,
  },
  avecEmplacement: {
    type: Boolean,
    default: true,
  },
  emplacement: {
    type: Object,
    default: () => {},
  },
  articles: {
    type: Array,
    required: true,
  },
  materielType: {
    type: Object,
    required: true,
  },
  controlesApplicables: {
    type: Array,
    default: () => [],
  },
  refresh: {
    type: Function,
    required: true,
  },
});

const couleurStore = useCouleurStore();
const controleStore = useControleStore();
const hasEditPermission = useHasPermission(permissions.MATERIEL.MODIFICATION);
const hasControlePermission = useHasPermission(permissions.MATERIEL.CONTROLE);

const indexedCouleurs = computed(() => indexedData(couleurStore.liste));

const controlesUsage = computed(() =>
  controleStore.liste.filter(
    (c) =>
      c.nb_execution_max != null &&
      (c.materiel_types ?? []).some((mt) => mt.materiel_type_id === materielType.id),
  ),
);

const controlesUsageParId = computed(() => indexedData(controlesUsage.value));

const lignes = computed(() =>
  articles.map((a) => ({
    ...a,
    ...Object.fromEntries(
      controlesUsage.value.map((c) => ["usage_" + c.id, a.usages?.[c.id] ?? 0]),
    ),
  })),
);

const usageControleDepuisCle = (key) =>
  controlesUsageParId.value[Number(key.replace("usage_", ""))];

const classeUsage = (n, controle) => {
  if (n >= controle.nb_execution_max) return "bg-danger";
  if (controle.nb_execution_preavis != null && n >= controle.nb_execution_preavis) {
    return "bg-warning";
  }
  return "bg-secondary";
};

const colonnes = computed(() => [
  ...(materielType.est_numerote ? [{ title: "Numéro", key: "numero" }] : []),
  ...(avecEmplacement
    ? [{ title: "Emplacement", key: "emplacement_sort", slot: "emplacement" }]
    : []),
  ...(avecEmplacement || emplacement?.est_compartimentable // TODO: Check si un emplacement est compartimentable pour remplacer le test est_compartimentable
    ? [{ title: "Compartiment", key: "compartiment" }]
    : []),
  ...(materielType.type === 3
    ? [
        { title: "Désignation", key: "designation" },
        { title: "Immatriculation", key: "immatriculation" },
        { title: "Chassis", key: "chassis" },
      ]
    : []),
  ...(materielType.est_taillee ? [{ title: "Taille", key: "taille" }] : []),
  ...controlesUsage.value.map((c) => ({
    title: c.nom,
    key: "usage_" + c.id,
    slot: "usage",
    formatter: (v) => `${v} / ${c.nb_execution_max}`,
  })),
  ...(materielType.est_perimable
    ? [{ title: "Péremption", key: "date_peremption", slot: "peremption" }]
    : []),
  { title: "Remarque", key: "remarque", slot: "remarque" },
  { title: "Ajouté", key: "created_at", type: "date" },
  // { title: 'Inventaire', key: 'inventaire' },
  // { title: 'Maintenance', key: 'maintenance' },
  { title: "Actions", slot: "actions" },
]);

const { showModal } = useModalStore();

const infoMateriel = (materiel) =>
  showModal({
    component: "ModalArticleInfo",
    data: materiel,
    size: 1,
  });

const editMateriel = (materiel) =>
  showModal({
    component: "ModalArticle",
    data: materiel,
    callback: refresh,
  });

const retourMateriel = (materiel) =>
  showModal({
    component: "ModalRetourUnique",
    data: materiel,
    callback: refresh,
  });

const attribuerMateriel = (materiel) =>
  showModal({
    component: "ModalAttributionUnique",
    data: materiel,
    callback: refresh,
  });

const controlerMateriel = (materiel) =>
  showModal({
    component: "ModalControleExec",
    data: materiel,
    callback: refresh,
  });

const supprimer = (article) =>
  showModal({
    component: "ModalSuppressionArticle",
    data: { articles: [article] },
    callback: refresh,
  });

const restaurer = (article) =>
  showModal({
    component: "ModalRestaurationArticle",
    data: { article },
    callback: refresh,
  });

const classeLigne = (article) => (article.supprime_le ? "fg-secondary opacity-50" : "");
</script>

<template>
  <base-table
    :loading="loading"
    :data="lignes"
    no-data="Aucune pièce"
    :fields="colonnes"
    :selectable="true"
    :row-class="classeLigne"
    :hide-download="hideDownload"
  >
    <template #emplacement="{ rowData }">
      <div v-if="rowData.sapeur_id" class="badge theme-primary">
        {{ rowData.sapeur }}
      </div>
      <div v-else>
        <tag-couleur
          v-for="e in rowData.emplacements"
          :key="e.id"
          :couleur="indexedCouleurs[e.couleur_id]"
          >{{ e.designation }}</tag-couleur
        >
      </div>
    </template>

    <template #peremption="{ rowData }">
      <span
        v-if="rowData.date_peremption"
        class="badge"
        :class="estPerime(rowData) ? 'theme-danger' : 'theme-secondary'"
      >
        {{ new Date(rowData.date_peremption).toLocaleDateString("fr-CH") }}
      </span>
    </template>

    <template #usage="{ key, rowData }">
      <div
        v-if="usageControleDepuisCle(key)"
        class="badge"
        :class="classeUsage(rowData[key], usageControleDepuisCle(key))"
      >
        {{ rowData[key] }} / {{ usageControleDepuisCle(key).nb_execution_max }}
      </div>
    </template>

    <template #remarque="{ rowData }">
      <div v-if="rowData.supprime_le" class="fst-italic">
        {{ libelleSuppression(rowData) }}
      </div>
      {{ rowData.remarque }}
    </template>

    <template #actions="{ rowData }">
      <button
        title="Info"
        class="btn-sm btn-outline theme-secondary border-0"
        @click="infoMateriel(rowData)"
      >
        <font-awesome-icon :icon="['fas', 'info-circle']" />
      </button>
      <button
        v-if="hasEditPermission && rowData.supprime_le"
        title="Restaurer"
        class="btn-sm btn-outline theme-success border-0"
        @click="restaurer(rowData)"
      >
        <font-awesome-icon :icon="['fas', 'rotate-left']" />
      </button>
      <template v-else>
        <button
          v-if="hasEditPermission"
          title="Modifier"
          class="btn-sm btn-outline theme-secondary border-0"
          @click="editMateriel(rowData)"
        >
          <font-awesome-icon :icon="['far', 'edit']" />
        </button>
        <button
          v-if="hasEditPermission && materielType.est_attribuable && rowData.sapeur_id !== null"
          title="Retour"
          class="btn-sm btn-outline theme-warning border-0"
          @click="retourMateriel(rowData)"
        >
          <font-awesome-icon :icon="['fas', 'person-circle-minus']" />
        </button>
        <button
          v-if="hasEditPermission && materielType.est_attribuable && rowData.sapeur_id === null"
          title="Attribuer"
          class="btn-sm btn-outline theme-primary border-0"
          @click="attribuerMateriel(rowData)"
        >
          <font-awesome-icon :icon="['fas', 'person-circle-plus']" />
        </button>
        <button
          v-if="hasControlePermission && controlesApplicables.length > 0"
          title="Contrôler"
          class="btn-sm btn-outline theme-success border-0"
          @click="controlerMateriel(rowData)"
        >
          <font-awesome-icon :icon="['far', 'clipboard']" />
        </button>
        <button
          v-if="hasEditPermission"
          title="Supprimer"
          class="btn-sm btn-outline theme-danger border-0"
          @click="supprimer(rowData)"
        >
          <font-awesome-icon :icon="['far', 'trash-alt']" />
        </button>
      </template>
    </template>
  </base-table>
</template>
