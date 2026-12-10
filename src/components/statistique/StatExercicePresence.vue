<script setup>
import { computed, ref, watchEffect } from "vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useFonctionStore } from "../../stores/sapeur/Fonction.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useExerciceStore } from "../../stores/exercice/Exercice.js";
import { useExerciceCategorieStore } from "../../stores/exercice/ExerciceCategorie.js";
import { useExcuseTypeStore } from "../../stores/exercice/ExcuseType.js";
import { useExerciceComptableStore } from "../../stores/comptabilite/ExerciceComptable.js";
import { useStatistiqueStore } from "../../stores/statistique/Statistique.js";
import { exportFileName } from "../../tools/index.js";
import { EXERCICE_STATUT, noReviewReason } from "../../tools/exercice.js";

const sapeurStore = useSapeurStore();
const fonctionStore = useFonctionStore();
const localiteStore = useLocaliteStore();
const exerciceStore = useExerciceStore();
const exerciceCategorieStore = useExerciceCategorieStore();
const excuseTypeStore = useExcuseTypeStore();
const exerciceComptableStore = useExerciceComptableStore();
const statistiqueStore = useStatistiqueStore();

await Promise.all([
  localiteStore.fetchLocalites(),
  fonctionStore.fetchFonctions(),
  sapeurStore.fetchSapeurs(),
  excuseTypeStore.fetchExcuseTypes(),
  exerciceCategorieStore.fetchExerciceCategories(),
]);
await exerciceComptableStore.fetchExercicesComptables();

const exercices = computed(() =>
  exerciceStore.liste.slice().sort((a, b) => new Date(a.date) - new Date(b.date)),
);
const localites = computed(() => localiteStore.liste);
const sapeurs = computed(() => sapeurStore.liste);
const localiteExercices = computed(() => {
  const loc = new Set(exercices.value.map((e) => e.localite_id));
  return localites.value.filter((l) => loc.has(l.id));
});
const localiteSapeurs = computed(() => {
  const loc = new Set(sapeurs.value.map((e) => e.localite_id));
  return localites.value.filter((l) => loc.has(l.id));
});
const categorieExercices = computed(() => {
  const cat = new Set(exercices.value.map((e) => e.exercice_categorie_id));
  return categories.value.filter((c) => cat.has(c.id));
});

const selectedCategories = ref([]);
const selectedSapeurDe = ref([]);
const selectedExerciceA = ref([]);

const loading = ref(true);
watchEffect(async () => {
  loading.value = true;
  await exerciceStore.fetchExercices(exerciceComptableStore.activeId);
  await statistiqueStore.fetchStatistiquePresenceExercice(exerciceComptableStore.activeId);
  selectedCategories.value = categorieExercices.value.map((c) => c.id);
  selectedSapeurDe.value = localiteSapeurs.value.map((l) => l.id);
  selectedExerciceA.value = localiteExercices.value.map((l) => l.id);

  loading.value = false;
});

const selectedSapeurId = ref(null);

const indexedSapeursLocaliteId = computed(() =>
  sapeurStore.liste.reduce((map, e) => {
    map.set(e.id, e.localite_id);
    return map;
  }, new Map()),
);
const fonctions = computed(() => fonctionStore.liste);
const indexedExercices = computed(() =>
  exerciceStore.liste.reduce((map, e) => {
    map.set(e.id, e);
    return map;
  }, new Map()),
);
const categories = computed(() => exerciceCategorieStore.liste);
const presences = computed(() =>
  statistiqueStore.presencesExercice.map((e) => ({
    ...e,
    sapeur_id: parseInt(e.sapeur_id),
    exercice_id: parseInt(e.exercice_id),
    convoque: parseInt(e.convoque),
    present: parseInt(e.present),
    absent: parseInt(e.absent),
    remplace: parseInt(e.remplace),
    excuse_type_id: parseInt(e.excuse_type_id),
    excuse_statut: parseInt(e.excuse_statut),
  })),
);
const excuses = computed(() => excuseTypeStore.liste);
const filteredSapeurs = computed(() => {
  const sapeurIds = new Set(presences.value.map((s) => s.sapeur_id));
  return sapeurs.value.filter((s) => sapeurIds.has(s.id));
});
const displayExercice = computed(() => {
  const selectedCat = new Set(selectedCategories.value);
  const selectedLoc = new Set(selectedExerciceA.value);
  return exercices.value.filter(
    (e) => selectedCat.has(e.exercice_categorie_id) && selectedLoc.has(e.localite_id),
  );
});

// Colonnes récapitulatives : celles du groupe « Présence » ne se chevauchent pas,
// celles du groupe « Absences » répartissent par statut les absences à revoir
const summaryColumns = [
  { key: "convoque", label: "Nb Cvq", description: "Nombre convoqué" },
  { key: "present", label: "Pré", description: "Nombre présent", group: "Présence" },
  { key: "remplace", label: "Rpl", description: "Nombre remplacé", group: "Présence" },
  { key: "excuse", label: "Exc", description: "Nombre excusé", group: "Présence" },
  {
    key: "absent",
    label: "Abs",
    description: "Nombre absent (non excusé)",
    group: "Présence",
  },
  { key: "nonRenseigne", label: "N/R", description: "Nombre non renseigné", group: "Présence" },
  {
    key: "aTraiter",
    label: "Atr",
    statut: "A traiter",
    description: "Absences à traiter",
    group: "Absences",
    badgeClass: "text-bg-secondary",
  },
  {
    key: "acceptee",
    label: "Ok",
    statut: "Acceptée",
    description: "Absences acceptées",
    group: "Absences",
    badgeClass: "text-bg-success",
  },
  {
    key: "refusee",
    label: "Ref",
    statut: "Refusée",
    description: "Absences refusées",
    group: "Absences",
    badgeClass: "text-bg-warning",
  },
  {
    key: "amendee",
    label: "Amd",
    statut: "Amendée",
    description: "Absences amendées",
    group: "Absences",
    badgeClass: "text-bg-danger",
  },
];
const statutColumns = summaryColumns.filter((c) => c.badgeClass);
const summaryGroups = summaryColumns.reduce((groups, c) => {
  const last = groups.at(-1);
  if (last && last.label === c.group) {
    last.span++;
  } else {
    groups.push({ label: c.group, span: 1 });
  }
  return groups;
}, []);
const excuseStatutKeys = { [-2]: "amendee", [-1]: "refusee", 0: "aTraiter", 1: "acceptee" };

// Une seule catégorie par ligne, dans le même ordre de priorité que la grille
const presenceType = (p) => {
  if (p.present) return "present";
  if (p.remplace) return "remplace";
  if (p.excuse_type_id) return "excuse";
  if (p.absent) return "absent";
  return "nonRenseigne";
};

// Absence à revoir : même règle que la liste des absences (tools/exercice.js)
const isToReview = (p) => {
  const exercice = indexedExercices.value.get(p.exercice_id);
  const amendable = categories.value.find(
    (c) => c.id == exercice?.exercice_categorie_id,
  )?.amendable;
  return !!exercice && !noReviewReason(exercice, p, amendable);
};

const computeStats = (presences) => {
  const stats = Object.fromEntries(summaryColumns.map((c) => [c.key, 0]));
  presences.forEach((p) => {
    const type = presenceType(p);
    if (p.convoque) stats.convoque++;
    // Non convoqué (pour information) : seule sa présence compte, pas son absence
    if (!p.convoque && type !== "present" && type !== "remplace") return;
    stats[type]++;

    // Statut compté seulement pour une absence à revoir
    if ((type === "excuse" || type === "absent") && isToReview(p)) {
      const key = excuseStatutKeys[p.excuse_statut];
      if (key) stats[key]++;
    }
  });
  return stats;
};
const computedData = computed(() => {
  const selectedLocaliteSapeur = new Set(selectedSapeurDe.value);
  const selectedLocaliteExercice = new Set(selectedExerciceA.value);
  const selectedExerciceCategorie = new Set(selectedCategories.value);

  const filteredPresences = presences.value.filter((p) => {
    const exercice = indexedExercices.value.get(p.exercice_id);
    return (
      selectedLocaliteExercice.has(exercice?.localite_id) &&
      selectedExerciceCategorie.has(exercice?.exercice_categorie_id) &&
      selectedLocaliteSapeur.has(indexedSapeursLocaliteId.value.get(p.sapeur_id))
    );
  });
  const sapeurIndexedPresence = filteredPresences.reduce((map, e) => {
    const sapeurList = map[e.sapeur_id] || [];
    map[e.sapeur_id] = [...sapeurList, e];
    return map;
  }, {});

  const sapeurExerciceIndexedPresence = filteredPresences.reduce((map, e) => {
    const sapeurMap = map.get(e.sapeur_id) || new Map();
    sapeurMap.set(e.exercice_id, e);
    map.set(e.sapeur_id, sapeurMap);
    return map;
  }, new Map());

  return filteredSapeurs.value
    .filter((s) => selectedLocaliteSapeur.has(s.localite_id))
    .map((s) => ({
      ...s,
      presences: displayExercice.value.map((e) =>
        sapeurExerciceIndexedPresence.get(s.id)?.get(e.id),
      ),
      stats: computeStats(sapeurIndexedPresence[s.id] || []),
      temp: sapeurIndexedPresence[s.id] || [],
      localite: localites.value.find((l) => l.id == s.localite_id)?.designation,
      fonction: fonctions.value.find((f) => f.id == s.fonction_id)?.nom || "-",
    }));
});

const computedStats = computed(() => {
  const selectedLocaliteSapeur = new Set(selectedSapeurDe.value);
  const selectedLocaliteExercice = new Set(selectedExerciceA.value);
  const selectedExerciceCategorie = new Set(selectedCategories.value);

  return computeStats(
    presences.value?.filter((p) => {
      const exercice = indexedExercices.value.get(p.exercice_id);
      return (
        selectedLocaliteExercice.has(exercice?.localite_id) &&
        selectedExerciceCategorie.has(exercice?.exercice_categorie_id) &&
        selectedLocaliteSapeur.has(indexedSapeursLocaliteId.value.get(p.sapeur_id))
      );
    }),
  );
});

const formatPresence = (presence) => {
  if (!presence) {
    return "";
  }
  if (presence.present) {
    return "✓";
  }
  if (presence.remplace) {
    return "Rpl";
  }
  if (presence.excuse_type_id) {
    const excuse = excuses.value.find((e) => e.id == presence.excuse_type_id);
    return excuse?.abreviation;
  }
  if (presence.absent) {
    return "✕";
  }
  return "–";
};
// La couleur du badge ne passe pas dans le CSV : le statut d'une absence à revoir est ajouté au texte
const statutSuffix = (presence) => {
  if (!isToReview(presence)) {
    return "";
  }
  const statut = statutColumns.find((c) => c.key === excuseStatutKeys[presence.excuse_statut]);
  return statut ? " – " + statut.statut : "";
};
const formatPresenceExport = (presence) => {
  if (!presence) {
    return "";
  }
  let prefix = "";
  if (!presence.convoque) {
    prefix = "A";
  }
  if (presence.present) {
    return prefix + "Présent";
  }
  if (presence.remplace) {
    return prefix + "Remplacé";
  }
  if (presence.excuse_type_id) {
    const excuse = excuses.value.find((e) => e.id == presence.excuse_type_id);
    return prefix + excuse?.designation + statutSuffix(presence);
  }
  if (presence.absent) {
    return prefix + "Absent" + statutSuffix(presence);
  }
  // Tiret demi-cadratin comme à l'écran : un "-" en début de cellule serait préfixé d'un ' par neutralizeFormula
  return prefix + "–";
};
const formatPresenceClass = (presence) => {
  if (!presence) {
    return "";
  }
  if (presence.excuse_statut == 1 || presence.present || presence.remplace) {
    return "text-bg-success";
  }
  // Présence non renseignée : ni absence ni excuse à traiter
  if (!presence.excuse_type_id && !presence.absent) {
    return "text-bg-light";
  }
  // Pas d'amende possible : rien à traiter
  const exercice = indexedExercices.value.get(presence.exercice_id);
  if (!categories.value.find((c) => c.id == exercice?.exercice_categorie_id)?.amendable) {
    return "text-bg-success";
  }
  if (presence.excuse_statut == -2) {
    return "text-bg-danger";
  }
  if (presence.excuse_statut == -1) {
    return "text-bg-warning";
  }
  if (presence.excuse_statut == 0) {
    return "text-bg-secondary";
  }
  if (presence.remplace || presence.statut == 1) {
    return "text-bg-success";
  }
};
// Same escaping as BaseTable: neutralizes spreadsheet formulas and quotes values
// containing the delimiter, otherwise a ";" shifts the columns of the export
const isPlainNumber = (s) => /^[-+]?\d+([.,]\d+)?$/.test(s);
const neutralizeFormula = (s) => (/^[=+\-@\t\r]/.test(s) && !isPlainNumber(s) ? "'" + s : s);
const csvEscape = (value) => {
  const s = neutralizeFormula(String(value ?? ""));
  return /[";\n\r]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
};
const toCvs = () => {
  // TODO: Migrate to BaseTable and remove duplicates
  const rows = [
    [
      "Sapeur",
      "Localité",
      "Fonction",
      ...displayExercice.value.map((e) => e.designation),
      ...summaryColumns.map((c) => c.description),
    ],
    [
      "",
      "",
      "",
      ...displayExercice.value.map((e) => new Date(e.date).toLocaleDateString("fr-CH")),
      ...summaryColumns.map(() => ""),
    ],
    ...computedData.value.map((s) => [
      s.nom_prenom,
      s.localite,
      s.fonction,
      ...s.presences.map((p) => formatPresenceExport(p)),
      ...summaryColumns.map((c) => s.stats[c.key]),
    ]),
    [
      `Total : ${displayExercice.value.length}`,
      "",
      "",
      ...displayExercice.value.map(() => ""),
      ...summaryColumns.map((c) => computedStats.value[c.key]),
    ],
  ];
  const csv = "\ufeff" + rows.map((row) => row.map(csvEscape).join(";")).join("\n");

  // Blob instead of an encodeURI data: URI, which truncated the file at the
  // first "#" (fragment separator) found in a value
  const url = window.URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  var link = document.createElement("a");
  link.setAttribute("href", url);
  const annee = exerciceComptableStore.liste.find(
    (e) => e.id == exerciceComptableStore.activeId,
  )?.annee;
  link.setAttribute("download", exportFileName(["statistiques-presences", annee], "csv"));
  document.body.appendChild(link); // Required for FF
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
</script>

<template>
  <div class="row">
    <div class="col-12 col-xl-6">
      <search aria-label="Filtres">
        <base-card title="Filtres" body-class="p-2 pb-0">
          <template #body>
            <div class="row">
              <div class="col-md-4">
                <base-multi-select
                  v-model="selectedCategories"
                  label="Catégorie :"
                  :options="categorieExercices"
                />
              </div>
              <div class="col-md-4">
                <base-multi-select
                  v-model="selectedSapeurDe"
                  label="Sapeur de :"
                  :options="localiteSapeurs"
                />
              </div>
              <div class="col-md-4">
                <base-multi-select
                  v-model="selectedExerciceA"
                  label="Exercice à :"
                  :options="localiteExercices"
                />
              </div>
            </div>
          </template>
        </base-card>
      </search>
    </div>
    <div class="col-12 col-xl-6">
      <base-card title="Légende">
        <template #default>
          <div id="legend-container" class="d-flex mt-2">
            <div class="col-6">
              <table class="table table-sm">
                <tr v-for="c in statutColumns" :key="c.key">
                  <td>
                    <span class="badge rounded-pill" :class="c.badgeClass">{{ c.label }}</span>
                  </td>
                </tr>
              </table>
            </div>
            <div id="legend-excuse" class="col-6">
              <table class="table table-sm">
                <thead>
                  <tr>
                    <th>Abr</th>
                    <th>Designation</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>✓</td>
                    <td>Présent</td>
                  </tr>
                  <tr>
                    <td>Rpl</td>
                    <td>Remplacé</td>
                  </tr>
                  <tr>
                    <td>✕</td>
                    <td>Absent (non excusé)</td>
                  </tr>
                  <tr>
                    <td>–</td>
                    <td>Non renseigné</td>
                  </tr>
                  <tr v-for="excuse in excuses" :key="excuse.id">
                    <td>{{ excuse.abreviation }}</td>
                    <td>Excusé, {{ excuse.designation }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </template>
      </base-card>
    </div>
    <div class="col-12">
      <base-card title="Stats Présences aux exercices">
        <template #default>
          <div>
            <table class="table table-sm table-header-rotated">
              <thead>
                <tr>
                  <th></th>
                  <th></th>
                  <th></th>
                  <th v-for="e in displayExercice" :key="e.id" class="rotate">
                    <div>
                      <span
                        :class="{
                          'text-decoration-line-through text-danger':
                            e.statut === EXERCICE_STATUT.ANNULE,
                        }"
                      >
                        {{ e.designation }}
                      </span>
                    </div>
                  </th>
                  <th
                    v-for="(g, index) in summaryGroups"
                    :key="index"
                    :colspan="g.span"
                    class="text-center align-bottom"
                  >
                    {{ g.label }}
                  </th>
                </tr>
              </thead>
              <thead class="table-bordered">
                <tr>
                  <th>Sapeur</th>
                  <th>Localité</th>
                  <th>Fonction</th>
                  <th
                    v-for="e in displayExercice"
                    :key="e.id"
                    class="fs-6 fw-normal text-center ps-0 pe-0 border border-1"
                    :class="{ 'bg-danger-subtle': e.statut === EXERCICE_STATUT.ANNULE }"
                  >
                    {{ new Date(e.date).toLocaleDateString("fr-CH").slice(0, 5) }}
                  </th>
                  <th
                    v-for="c in summaryColumns"
                    :key="c.key"
                    v-tooltip.bottom="c.description"
                    class="text-center"
                  >
                    <span v-if="c.badgeClass" class="badge rounded-pill" :class="c.badgeClass">{{
                      c.label
                    }}</span>
                    <template v-else>{{ c.label }}</template>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="!computedData.length">
                  <td :colspan="displayExercice.length + 3 + summaryColumns.length">
                    Aucun sapeur à afficher
                  </td>
                </tr>
                <tr
                  v-for="s in computedData"
                  :key="s.id"
                  :class="{ 'table-primary': selectedSapeurId == s.id }"
                  @click="selectedSapeurId = s.id"
                >
                  <td>{{ s.nom_prenom }}</td>
                  <td>{{ s.localite }}</td>
                  <td>{{ s.fonction }}</td>
                  <td
                    v-for="(p, index) in s.presences"
                    :key="displayExercice[index].id"
                    class="text-center table-border"
                    :class="{
                      'bg-danger-subtle': displayExercice[index].statut === EXERCICE_STATUT.ANNULE,
                    }"
                  >
                    <span class="badge rounded-pill presence-badge" :class="formatPresenceClass(p)"
                      ><font-awesome-icon
                        v-if="p && !p.convoque"
                        aria-label="Pour information"
                        aria-hidden="false"
                        v-tooltip.bottom="'Pour information'"
                        class="me-1"
                        :icon="['fas', 'info-circle']"
                      />{{ formatPresence(p) }}</span
                    >
                  </td>
                  <td v-for="c in summaryColumns" :key="c.key" class="text-center">
                    {{ s.stats[c.key] }}
                  </td>
                </tr>
              </tbody>
              <thead>
                <tr>
                  <th colspan="3">Total : {{ displayExercice.length }}</th>
                  <th v-if="displayExercice.length" :colspan="displayExercice.length"></th>
                  <th v-for="c in summaryColumns" :key="c.key" class="text-center">
                    {{ computedStats[c.key] }}
                  </th>
                </tr>
              </thead>
            </table>
            <div class="d-grid gap-2 d-md-block m-2">
              <button class="btn" title="Export CSV" @click="toCvs">
                <font-awesome-icon :icon="['fas', 'file-csv']" size="xl" />
              </button>
            </div>
            <!-- <h4>TODO:</h4>
          <ul>
            <li>Exporter dans Excel</li>
            <li>Graphique d'un simple tableau</li>
          </ul>-->
          </div>
        </template>
      </base-card>
    </div>
  </div>
</template>

<style scoped>
#legend-container {
  max-height: 140px;
}

#legend-excuse {
  overflow-y: scroll;
}

.table-header-rotated {
  border-collapse: collapse;
}

.table-header-rotated th.rotate {
  height: 250px;
  min-width: 40px;
  white-space: nowrap;
}

.table-header-rotated th {
  white-space: nowrap;
}

.table-border {
  border-width: 1px;
}

.presence-badge {
  cursor: default;
}

.table-header-rotated th.rotate > div {
  -webkit-transform: translate(25px, 1px) rotate(315deg);
  -ms-transform: translate(25px, 1px) rotate(315deg);
  transform: translate(25px, 1px) rotate(315deg);
  width: 10px;
}

.table-header-rotated th.rotate > div > span {
  border-bottom: 1px solid #000;
  padding: 5px 10px 5px 0px;
}

.table-header-rotated th.row-header {
  padding: 0 10px;
  border-bottom: 1px solid #ccc;
}

thead {
  position: sticky;
  top: 0;
  z-index: 12;
  background-color: var(--bs-table-bg);
}
</style>
