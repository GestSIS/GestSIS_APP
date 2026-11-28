<script setup>
import { ref } from "vue";
import ControleService from "../../services/materiel/ControleService.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import permissions from "../../composables/permissions.js";

const hasEditPermission = useHasPermission(permissions.MATERIEL.MODIFICATION);
const hasControlePermission = useHasPermission(permissions.MATERIEL.CONTROLE);

const controles = ref([]);
const loading = ref(true);

const compterStatuts = (articles) => ({
  depasse: articles.filter((a) => a.statut === "danger").length,
  preavis: articles.filter((a) => a.statut === "warning").length,
});

const loadArticles = async () => {
  loading.value = true;
  controles.value = (await ControleService.getArticlesLimiteExecutions()).map((c) => ({
    controle_id: c.controle_id,
    nom: c.nom,
    articles: c.articles,
    compte: compterStatuts(c.articles),
  }));
  loading.value = false;
};
await loadArticles();

const colonnes = [
  { title: "Contrôle", key: "nom" },
  { title: "Statut", slot: "statutGlobal" },
  { title: "Actions", slot: "actions" },
];

const colonnesArticles = [
  { title: "Type", key: "type_designation" },
  { title: "Numéro", key: "numero" },
  { title: "Désignation", key: "designation" },
  { title: "Emplacement / Sapeur", slot: "localisation" },
  { title: "Nb contrôles", slot: "nbExecutions" },
  { title: "Actions", slot: "actions" },
];

const { showModal } = useModalStore();
// L'article est listé sous un contrôle donné : on présélectionne ce contrôle
// plutôt que de laisser le modal retomber sur le premier applicable au type.
const controler = (article, controleId) =>
  showModal({
    component: "ModalControleExec",
    data: { ...article, controleId },
    callback: loadArticles,
  });

const supprimer = (article) =>
  showModal({
    component: "ModalSuppressionArticle",
    data: { articles: [article] },
    callback: loadArticles,
  });
</script>

<template>
  <base-card title="Nombre de contrôles dépassé / en préavis">
    <template #header>
      <router-link :to="{ name: 'materiel-controles' }" class="btn-outline theme-primary btn-sm">
        Voir les contrôles
      </router-link>
    </template>
    <template #body-table>
      <base-table
        :loading="loading"
        :data="controles"
        :fields="colonnes"
        select-key="controle_id"
        :detail-row-column="true"
        :hide-download="true"
        no-data="Aucun contrôle en attente"
      >
        <template #statutGlobal="{ rowData }">
          <span v-if="rowData.compte.depasse" class="badge theme-danger me-1">
            {{ rowData.compte.depasse }} dépassé(s)
          </span>
          <span v-if="rowData.compte.preavis" class="badge theme-warning me-1">
            {{ rowData.compte.preavis }} en préavis
          </span>
        </template>

        <template #actions="{ rowData }">
          <router-link
            title="Ouvrir le contrôle"
            class="btn-sm btn-outline theme-primary border-0"
            :to="{ name: 'materiel-controles-details', params: { id: rowData.controle_id } }"
          >
            <font-awesome-icon :icon="['fas', 'up-right-from-square']" />
          </router-link>
        </template>

        <template #detail-row="{ rowData }">
          <base-table
            :data="rowData.articles"
            :fields="colonnesArticles"
            :hide-download="true"
            no-data="Aucun article"
          >
            <template #localisation="{ rowData: article }">
              {{ article.sapeur || article.emplacement || "-" }}
            </template>
            <template #nbExecutions="{ rowData: article }">
              <span
                class="badge"
                :class="article.statut === 'danger' ? 'theme-danger' : 'theme-warning'"
              >
                {{ article.nb_executions }} / {{ article.nb_execution_max }}
              </span>
            </template>
            <template #actions="{ rowData: article }">
              <button
                v-if="hasControlePermission"
                title="Contrôler"
                class="btn-sm btn-sm btn-outline theme-success border-0"
                @click="controler(article, rowData.controle_id)"
              >
                <font-awesome-icon :icon="['far', 'clipboard']" />
              </button>
              <button
                v-if="hasEditPermission"
                title="Supprimer"
                class="btn-sm btn-sm btn-outline theme-danger border-0"
                @click="supprimer(article)"
              >
                <font-awesome-icon :icon="['far', 'trash-alt']" />
              </button>
            </template>
          </base-table>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
