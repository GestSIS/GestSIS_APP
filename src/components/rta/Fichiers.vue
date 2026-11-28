<script setup>
import { computed, reactive, ref } from "vue";
import RtaService from "../../services/RtaService.js";
import { useRtaStore } from "../../stores/rta/Rta.js";
import PdfViewer from "../pdf/PdfViewer.vue";
import EditableTree from "../editable_tree/EditableTree.vue";
import { useDownload } from "../../composables/useDownload.js";
import {
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectInput,
  SelectClear,
  SelectTrailingIcon,
  SelectPopover,
  SelectListbox,
  SelectNoOptions,
  SelectOption,
} from "vue3-select-component/primitives";

const rtaStore = useRtaStore();
const { download } = useDownload();
const loadError = ref(null);
rtaStore
  .fetchFichiers()
  .catch(
    (err) => (loadError.value = err?.message ?? "Erreur lors de la récupération des données RTA"),
  );

const telechargerFichier = (fichier) =>
  download(
    () => RtaService.downloadFichier(fichier.id, fichier.nom),
    "Erreur lors du téléchargement du fichier",
  );

const isPdf = (fichier) => fichier?.nom?.endsWith(".pdf") ?? false;

const fileType = (fichier) => {
  if (fichier.nom.endsWith(".pdf")) return "pdf";
  if (fichier.nom.endsWith(".docx") || fichier.nom.endsWith(".odt")) return "word";
  if (fichier.nom.endsWith(".xlsx") || fichier.nom.endsWith(".ods")) return "excel";
  return "file";
};

const types = {
  pdf: { icon: ["far", "file-pdf"], color: "#e74c3c" },
  word: { icon: ["far", "file-word"], color: "#2980b9" },
  excel: { icon: ["far", "file-excel"], color: "#27ae60" },
  file: { icon: ["far", "file"], color: "#7f8c8d" },
};

const computedFichiers = computed(() =>
  rtaStore.fichiers.map((f) => ({
    ...f,
    key: "f-" + f.id,
    type: fileType(f),
    label: f.nom,
    description: new Date(f.updated_at ?? f.created_at).toLocaleString().slice(0, 16),
  })),
);

// Liste à plat pour le select mobile : seuls les fichiers (pas les dossiers)
// sont sélectionnables, avec le chemin complet comme libellé, dans le même
// ordre que l'arbre (un dossier puis tout son contenu avant le suivant).
const flatFichiers = computed(() => {
  const walk = (nodes, chemin) =>
    nodes.flatMap((n) => {
      const nomChemin = [...chemin, n.nom];
      const dossier = Array.isArray(n.children) && n.children.length > 0;
      return dossier
        ? walk(n.children, nomChemin)
        : [{ ...n, value: n.id, label: nomChemin.join(" / ") }];
    });
  return walk(computedFichiers.value, []);
});

const selectedFichier = reactive({ metadata: null, content: null });
const previewLoading = ref(false);
const previewError = ref(null);

const selectFichier = (node) => {
  const fichier = node?.data;
  if (!fichier) {
    return;
  }
  selectedFichier.metadata = fichier;
  selectedFichier.content = null;
  previewError.value = null;
  if (isPdf(fichier)) {
    previewLoading.value = true;
    RtaService.downloadFichier(fichier.id)
      .then((response) => {
        selectedFichier.content = response.data;
      })
      .catch((err) => {
        previewError.value = err?.message ?? "Erreur lors de la récupération du fichier";
      })
      .finally(() => (previewLoading.value = false));
  }
};

const selectedFichierId = computed({
  get: () => selectedFichier.metadata?.id ?? null,
  set: (value) => {
    const fichier = flatFichiers.value.find((f) => f.value === value);
    if (fichier) {
      selectFichier({ data: fichier });
    } else {
      selectedFichier.metadata = null;
      selectedFichier.content = null;
      previewError.value = null;
    }
  },
});
</script>

<template>
  <div v-if="loadError" class="alert theme-danger" role="alert">
    <div class="flex-grow-1">
      {{ loadError }}
    </div>
  </div>
  <div class="row">
    <div class="col-12 md:col-3">
      <!-- Mobile : select unique à plat, recherche intégrée sur le libellé
      complet (chemin du fichier), même approche que la navigation matériel. -->
      <div data-assembled-select class="md:d-none mb-3">
        <select-root v-model="selectedFichierId" searchable clearable>
          <select-trigger>
            <select-value placeholder="Sélectionnez un fichier">
              <template #default="{ selectedOptions }">
                <template v-for="sel in selectedOptions" :key="sel.value">
                  <font-awesome-icon
                    :icon="types[sel.type]?.icon"
                    :color="types[sel.type]?.color"
                  />
                  {{ sel.label }}
                </template>
              </template>
            </select-value>
            <select-input />
            <select-clear />
            <select-trailing-icon />
          </select-trigger>
          <select-popover>
            <select-listbox>
              <select-no-options>Aucun résultat</select-no-options>
              <select-option
                v-for="fichier in flatFichiers"
                :key="fichier.value"
                :value="fichier.value"
                :label="fichier.label"
              >
                <font-awesome-icon
                  :icon="types[fichier.type]?.icon"
                  :color="types[fichier.type]?.color"
                />
                {{ fichier.label }}
              </select-option>
            </select-listbox>
          </select-popover>
        </select-root>
      </div>

      <!-- Desktop : arbre complet. -->
      <div class="d-none md:d-block">
        <base-card title="GestSIS">
          <template #body-table>
            <editable-tree
              :tree="computedFichiers"
              :types="types"
              :active="{ data: selectedFichier.metadata }"
              selectable
              @selected="selectFichier"
            >
              <template #default="{ node }">
                <button
                  class="btn-sm btn-outline theme-primary border-0 ms-auto ps-1 pe-1"
                  type="button"
                  aria-label="Télécharger le fichier"
                  @click.stop="telechargerFichier(node.data)"
                >
                  <font-awesome-icon :icon="['fas', 'file-arrow-down']" />
                </button>
              </template>
            </editable-tree>
          </template>
        </base-card>
      </div>
    </div>
    <div class="col-12 md:col-9">
      <base-card>
        <template v-if="selectedFichier.metadata" #header>
          <div>
            <h3 class="card-title m-0">{{ selectedFichier.metadata.nom }}</h3>
            <em>{{
              new Date(selectedFichier.metadata.updated_at ?? selectedFichier.metadata.created_at)
                .toLocaleString()
                .slice(0, 16)
            }}</em>
          </div>
          <button
            class="btn-sm btn-solid theme-primary"
            @click="telechargerFichier(selectedFichier.metadata)"
          >
            <font-awesome-icon :icon="['fas', 'download']" />
            Télécharger
          </button>
        </template>
        <template #body>
          <div v-if="!selectedFichier.metadata">Sélectionnez un fichier</div>
          <div v-else-if="previewLoading">Chargement...</div>
          <div v-else-if="previewError" class="alert theme-danger mb-0" role="alert">
            <div class="flex-grow-1">
              {{ previewError }}
            </div>
          </div>
          <pdf-viewer
            v-else-if="isPdf(selectedFichier.metadata)"
            :pdf-data="selectedFichier.content"
          />
          <div v-else>Aperçu non disponible pour ce type de fichier</div>
        </template>
      </base-card>
    </div>
  </div>
</template>
