<script setup>
import { computed, ref, useSlots, watch } from "vue";
import { useRoute } from "vue-router";
import { exportFileName, toLocalIsoDate } from "../../tools/index.js";
import { formatDate, formatDateTime, formatNumber, formatTime } from "../../tools/formatters.js";

const {
  data,
  groupedData,
  fields,
  noData,
  selectable,
  selectKey,
  rowClass,
  rowSelectedClass,
  detailRowColumn,
  detailRowColumnHideButton,
  hideDownload,
  showCount,
  sortable,
} = defineProps({
  data: {
    type: Array,
    default: () => [],
  },
  groupedData: {
    type: Array,
    default: () => [],
  },
  fields: {
    type: Array,
    default: () => [],
  },
  loading: {
    type: Boolean,
    default: false,
  },

  noData: {
    type: String,
    default: () => "Aucune donnée à afficher",
  },
  selectable: {
    type: Boolean,
    default: false,
  },
  selectKey: {
    type: String,
    default: "id",
  },
  rowClass: {
    type: [String, Function],
    default: () => "",
  },
  rowSelectedClass: {
    type: String,
    default: "table-primary",
  },
  detailRowColumn: {
    // Pour afficher la colonne détail-row
    type: Boolean,
    default: false,
  },
  detailRowColumnHideButton: {
    // Fonction pour cacher la bouton toggle detail-row de certaines lignes
    type: Function,
    default: () => false,
  },
  hideDownload: {
    type: Boolean,
    default: false,
  },
  showCount: {
    // Pour afficher le nombre de lignes dans le pied du tableau
    type: Boolean,
    default: false,
  },
  sortable: {
    // false : pas de tri par colonne, et les groupes gardent l'ordre de groupedData
    type: Boolean,
    default: true,
  },
});
const emit = defineEmits(["selected"]);
const slots = useSlots();

const sorted = ref({
  key: null,
  asc: true,
  func: (a) => a,
});
const selected = ref(null);

// data à plat, que les lignes viennent de `data` ou (si groupée) de `groupedData` :
// utilisé partout où on doit connaître "toutes les lignes" indépendamment du groupement
// (bascule tout ouvrir/fermer, export CSV).
// Nombre de colonnes réellement affichées : comme l'en-tête, la colonne de détail
// n'apparaît que s'il y a des lignes.
const colspan = computed(
  () => fields.length + (detailRowColumn && (data.length || groupedData.length) ? 1 : 0),
);

const allRows = computed(() =>
  groupedData.length > 0 ? groupedData.flatMap((g) => g.data) : data,
);

const detailsRowVisibility = ref(
  slots["detail-row"] ? Object.fromEntries(allRows.value.map((d) => [d[selectKey], false])) : {},
);
const defaultFormatter = (e) => e;

const isEmpty = (v) => v === null || v === undefined || v === "";

// Les valeurs vides (null/undefined/"") sont toujours placées en fin de liste,
// quel que soit le sens du tri : sinon le comparateur devient incohérent
// (ex. "2026-01-01".localeCompare(null) ou null - "2026-01-01" = NaN).
const compareRows = (a, b, key, func, asc) => {
  let aVal = func(a[key]);
  let bVal = func(b[key]);
  const aEmpty = isEmpty(aVal);
  const bEmpty = isEmpty(bVal);
  if (aEmpty || bEmpty) return aEmpty === bEmpty ? 0 : aEmpty ? 1 : -1;
  if (parseInt(aVal, 10) == aVal && parseInt(bVal, 10) == bVal) {
    aVal = parseInt(aVal, 10);
    bVal = parseInt(bVal, 10);
  }
  const res =
    typeof aVal === "string" && typeof bVal === "string" ? aVal.localeCompare(bVal) : aVal - bVal;
  return asc ? res : -1 * res;
};

const sortedData = computed(() => {
  const sortedData = [...data];
  const func = sorted.value.func;
  const key = sorted.value.key;
  if (key) {
    sortedData.sort((a, b) => compareRows(a, b, key, func, sorted.value.asc));
  }

  return sortedData;
});

const sortedGroupedData = computed(() => {
  return groupedData
    .map((g) => ({
      ...g,
      data: [...g.data].sort((a1, a2) => {
        const key = sorted.value.key;
        if (!key) return 0;
        return compareRows(a1, a2, key, sorted.value.func, sorted.value.asc);
      }),
    }))
    .sort((a, b) => (sortable ? a.label?.localeCompare(b.label) : 0));
});

const actions = computed(() => {
  return {
    select: select,
    showDetailRow: showDetailRow,
    hideDetailRow: hideDetailRow,
    toggleDetailRow: toggleDetailRow,
  };
});

watch(
  () => data,
  (val) => {
    if (selected.value) {
      // Watcher pour déselectionner l'élément actif en cas de suppression
      if (val.filter((e) => e[selectKey] === selected.value).length <= 0) {
        emit("selected", null);
      }
    }
  },
);

// Neutralise l'injection de formule : une valeur saisie (y compris via le formulaire public
// de recrutement) qui commence par = + - @ ou un caractère de contrôle serait interprétée
// comme formule par Excel/LibreOffice. Les nombres (négatifs inclus) restent intacts.
const isPlainNumber = (s) => /^[-+]?\d+([.,]\d+)?$/.test(s);
const neutralizeFormula = (s) => (/^[=+\-@\t\r]/.test(s) && !isPlainNumber(s) ? "'" + s : s);

// Quote values containing the delimiter, quotes or newlines (RFC 4180),
// otherwise a ";" inside a value shifts the columns of the export
const csvEscape = (value) => {
  const s = neutralizeFormula(String(value ?? ""));
  return /[";\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
};

const exportRows = computed(() =>
  groupedData.length > 0 ? groupedData.flatMap((g) => g.data) : sortedData.value,
);

const route = useRoute();

// Formatage par `type` de colonne, commun à l'affichage et à l'export CSV (même rendu des dates).
// Boolean et multiline ont un rendu propre (case à cocher, retours à la ligne) : pas ici.
const TYPE_FORMATTERS = new Map([
  ["date", formatDate],
  [Date, formatDate],
  ["datetime", formatDateTime],
  ["time", formatTime],
  ["number", formatNumber],
  [Number, formatNumber],
]);
// CSV : les nombres restent bruts (1234.5) pour qu'Excel les lise comme des nombres.
const CSV_RAW_TYPES = new Set(["number", Number]);
const typeFormatter = (field) => TYPE_FORMATTERS.get(field.type);
// Dates et heures rendues dans un <time datetime="valeur brute de l'API"> (lisible par machine)
const TIME_TYPES = new Set(["date", Date, "datetime", "time"]);

// Valeur d'une cellule typée : d'abord le `formatter` du champ (calcul, ex. amende en négatif),
// puis la mise en forme du type (présentation). `brut` : sans mise en forme (export CSV des nombres).
const valeurTypee = (field, row, { brut = false } = {}) => {
  const valeur = field.formatter ? field.formatter(row[field.key], row) : row[field.key];
  return brut ? valeur : typeFormatter(field)(valeur, row);
};

const toCvs = () => {
  // "\ufeff" = BOM UTF-8 : sans lui Excel ouvre le CSV en Latin-1 et casse les accents
  const csv =
    "\ufeff" +
    fields
      .filter((f) => !f.slot || f.formatter)
      .map((f) => csvEscape(f.title))
      .join(";") +
    "\n" +
    exportRows.value
      .map((e) =>
        fields
          .filter((f) => !f.slot || f.formatter)
          .map((f) => {
            if (f.type === "boolean" || f.type === Boolean) {
              return e[f.key] ? "vrai" : "faux";
            }
            if (typeFormatter(f)) {
              return csvEscape(valeurTypee(f, e, { brut: CSV_RAW_TYPES.has(f.type) }));
            }
            return csvEscape((f.formatter || defaultFormatter)(e[f.key], e));
          })
          .join(";"),
      )
      .join("\n");

  // Blob instead of an encodeURI data: URI, which truncated the file at the
  // first "#" (fragment separator) found in a value
  const url = window.URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  var link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", exportFileName([route.name ?? "export", toLocalIsoDate()], "csv"));
  document.body.appendChild(link); // Required for FF
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// Clé de colonne unique : les colonnes slot (ex. `actions`) n'ont souvent pas de `key`.
const fieldKey = (field, index) => field.key ?? field.slot ?? index;

// Colonnes triables uniquement (même condition que sort() et le bouton de tri).
const ariaSort = (field) => {
  const sortKey = field.sortKey ?? field.key;
  if (!sortable || !sortKey) return undefined;
  if (sorted.value.key !== sortKey) return "none";
  return sorted.value.asc ? "ascending" : "descending";
};

const sort = (field) => {
  const sortKey = field.sortKey ?? field.key;
  if (sortKey) {
    if (sorted.value.key === sortKey) {
      sorted.value.asc = !sorted.value.asc;
    } else {
      sorted.value = { ...sorted.value, key: sortKey, asc: true };
      //TODO: Ajout support pour custom function of sort
    }
  }
};
const select = (row) => {
  if (selectable) {
    selected.value = row[selectKey];
    emit("selected", row);
  }
};
const showDetailRow = (id) => {
  detailsRowVisibility.value = {
    ...detailsRowVisibility.value,
    [id]: true,
  };
};
const showAllDetailRow = () => {
  detailsRowVisibility.value = Object.fromEntries([
    ...Object.keys(detailsRowVisibility.value).map((key) => [key, true]),
    ...allRows.value.map((d) => [d[selectKey], true]),
  ]);
};
const hideDetailRow = (id) => {
  detailsRowVisibility.value = {
    ...detailsRowVisibility.value,
    [id]: false,
  };
};
const hideAllDetailRow = () => {
  detailsRowVisibility.value = Object.fromEntries([
    ...Object.keys(detailsRowVisibility.value).map((key) => [key, false]),
    ...allRows.value.map((d) => [d[selectKey], false]),
  ]);
};
const toggleDetailRow = (id) => {
  detailsRowVisibility.value = {
    ...detailsRowVisibility.value,
    [id]: !detailsRowVisibility.value[id],
  };
};
const toggleAllDetailRow = () => {
  const allVisible = allRows.value.every((d) => detailsRowVisibility.value[d[selectKey]]);
  detailsRowVisibility.value = Object.fromEntries(
    allRows.value.map((d) => [d[selectKey], !allVisible]),
  );
};

defineExpose({
  toggleAllDetailRow,
  toggleDetailRow,
  hideAllDetailRow,
  hideDetailRow,
  showAllDetailRow,
  showDetailRow,
});
</script>

<template>
  <table class="table table-sm table-hover mb-0 base-table" :aria-busy="loading">
    <caption v-if="loading && allRows.length" class="base-table-overlay">
      <div class="spinner-border base-table-overlay-spinner" role="status">
        <span class="visually-hidden">Chargement...</span>
      </div>
    </caption>
    <slot name="head">
      <thead>
        <tr>
          <th v-if="detailRowColumn && (data.length || groupedData.length)" scope="col">
            <button
              v-if="allRows.every((d) => detailsRowVisibility[d[selectKey]])"
              aria-label="Replier toutes les lignes"
              class="btn btn-link border-0"
              @click="hideAllDetailRow"
            >
              <font-awesome-icon
                :icon="['fas', 'down-left-and-up-right-to-center']"
                :rotation="90"
              />
            </button>
            <button
              v-else
              aria-label="Déplier toutes les lignes"
              class="btn btn-link border-0"
              @click="showAllDetailRow"
            >
              <font-awesome-icon
                :icon="['fas', 'up-right-and-down-left-from-center']"
                :rotation="90"
              />
            </button>
          </th>
          <th
            v-for="(f, index) in fields"
            :key="fieldKey(f, index)"
            scope="col"
            :class="[f.titleClass, f.type === 'boolean' || f.type === Boolean ? 'text-center' : '']"
            :aria-sort="ariaSort(f)"
          >
            <!-- Bouton sans apparence propre (reset Bootstrap) : accessible au clavier et lecteur d'écran -->
            <button
              v-if="sortable && (f.sortKey ?? f.key)"
              type="button"
              class="border-0 bg-transparent p-0 text-reset"
              @click="sort(f)"
            >
              <font-awesome-icon
                v-if="sorted.key == (f.sortKey ?? f.key) && sorted.asc"
                :icon="['fas', 'sort-down']"
              />
              <font-awesome-icon
                v-else-if="sorted.key == (f.sortKey ?? f.key) && !sorted.asc"
                :icon="['fas', 'sort-up']"
              />
              <font-awesome-icon v-else :icon="['fas', 'sort']" />
              {{ f.title }}
            </button>
            <template v-else>{{ f.title }}</template>
          </th>
        </tr>
      </thead>
    </slot>
    <tbody
      v-for="groupe in sortedGroupedData.length === 0
        ? [{ key: 'default', data: sortedData }]
        : sortedGroupedData"
      :key="groupe.key"
    >
      <tr v-if="!groupe.data.length">
        <td :colspan="colspan" :class="{ 'text-center': loading }">
          <div v-if="loading" class="spinner-border my-2" role="status">
            <span class="visually-hidden">Chargement...</span>
          </div>
          <template v-else>{{ noData }}</template>
        </td>
      </tr>

      <tr v-if="sortedGroupedData.length > 0" class="groupe-header">
        <th :colspan="colspan" scope="rowgroup">
          <slot name="groupeHeader" v-bind="groupe">{{ groupe.label }}</slot>
        </th>
      </tr>

      <template v-for="r in groupe.data" :key="'main-' + r[selectKey]">
        <tr
          :class="[
            selected == r[selectKey] ? rowSelectedClass : '',
            typeof rowClass === 'function' ? rowClass(r, selected == r[selectKey]) : rowClass,
          ]"
          @click="select(r)"
        >
          <td v-if="detailRowColumn" class="details-width">
            <button
              v-if="!detailRowColumnHideButton(r)"
              :aria-label="
                detailsRowVisibility[r[selectKey]] ? 'Replier le détail' : 'Déplier le détail'
              "
              :aria-expanded="detailsRowVisibility[r[selectKey]] || false"
              class="btn btn-link border-0"
              @click="toggleDetailRow(r[selectKey])"
            >
              <font-awesome-icon
                v-if="detailsRowVisibility[r[selectKey]] || false"
                :icon="['fas', 'angle-down']"
              />
              <font-awesome-icon
                v-if="!detailsRowVisibility[r[selectKey]]"
                :icon="['fas', 'angle-right']"
              />
            </button>
          </td>
          <td
            v-for="(f, index) in fields"
            :key="fieldKey(f, index)"
            :class="[
              f.columnClass,
              f.type === 'boolean' || f.type === Boolean ? 'text-center' : '',
            ]"
          >
            <!-- Boolean types -->
            <template v-if="f.type === 'boolean' || f.type === Boolean">
              <input
                :id="f.key + '-' + r[selectKey]"
                type="checkbox"
                class="form-check-input"
                :checked="r[f.key]"
                disabled
              /><label v-if="f.labelKey">{{ r[f.labelKey] }}</label>
            </template>
            <!-- Dates, heures, nombres : voir TYPE_FORMATTERS -->
            <template v-else-if="typeFormatter(f)">
              <time
                v-if="TIME_TYPES.has(f.type) && !isEmpty(valeurTypee(f, r, { brut: true }))"
                :datetime="valeurTypee(f, r, { brut: true })"
              >
                {{ valeurTypee(f, r) }}
              </time>
              <template v-else>{{ valeurTypee(f, r) }}</template>
            </template>
            <!-- Multiline types -->
            <template v-else-if="f.type === 'multiline'">
              <template v-for="(line, i) in (r[f.key] ?? '').toString().split('\n')" :key="i">
                {{ line }}<br />
              </template>
            </template>
            <!-- No type -->
            <slot
              v-else
              :name="f.slot"
              v-bind="{
                key: f.key,
                value: r[f.key],
                actions,
                status: {
                  selected: selected == r[selectKey],
                  detailRowVisible: detailsRowVisibility[r[selectKey]],
                },
                rowData: r,
                formatter: f.formatter || defaultFormatter,
              }"
            >
              {{ (f.formatter || defaultFormatter)(r[f.key], r) }}
            </slot>
          </td>
        </tr>
        <tr
          v-if="detailsRowVisibility[r[selectKey]] && !detailRowColumnHideButton(r)"
          :key="'detail-' + r[selectKey]"
          :class="r.rowClass"
        >
          <td :colspan="colspan" class="p-0 detail-row">
            <div>
              <slot name="detail-row" v-bind="{ rowData: r }"></slot>
            </div>
          </td>
        </tr>
      </template>
    </tbody>
    <tfoot>
      <slot name="foot" v-bind="{ data, colspan }"></slot>
      <tr v-if="showCount">
        <th :colspan="colspan">Nombre : {{ allRows.length }}</th>
      </tr>
      <tr v-if="!hideDownload">
        <td :colspan="colspan" class="p-0">
          <button class="btn m-2" title="Export CSV" @click="toCvs">
            <font-awesome-icon :icon="['fas', 'file-csv']" size="xl" />
          </button>
        </td>
      </tr>
    </tfoot>
  </table>
</template>

<style scoped>
.base-table {
  position: relative;
}

.base-table-overlay {
  position: absolute;
  inset: 0;
  padding: 0;
  z-index: 2;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  background-color: rgba(var(--bs-body-bg-rgb), 0.4);
  backdrop-filter: blur(2px);
  cursor: progress;
}

/* Reste visible au milieu de l'écran sur une longue table. */
.base-table-overlay-spinner {
  position: sticky;
  top: calc(50vh - 1rem);
  margin: 1rem 0;
}

th,
tr {
  cursor: pointer;
}

/* En-tête de groupe : table-secondary a des couleurs fixes (très claires en mode
   sombre), --bs-secondary-bg suit le thème. */
.groupe-header {
  --bs-table-bg-type: var(--bs-secondary-bg);
}

.details-width {
  width: 8px;
}

.detail-row > * {
  margin-left: 33px;
  border-left: 1px solid lightgrey;
}
</style>
