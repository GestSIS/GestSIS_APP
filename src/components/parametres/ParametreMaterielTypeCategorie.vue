<script setup>
import { useMaterielTypeStore } from "../../stores/materiel/Type";
import { useMaterielCategorieStore } from "../../stores/materiel/Categorie";
import { computed, ref } from "vue";
import { groupedByData, indexedData } from "../../tools/index.js";
import { useCouleurStore } from "../../stores/materiel/Couleur";
import TagCouleur from "../materiel/TagCouleur.vue";
import { useModalStore } from "../../stores/common/Modal.js";
import { useSubmit } from "../../composables/useSubmit.js";
import { useNotification } from "../../composables/useNotification.js";

const couleurStore = useCouleurStore();
const typeStore = useMaterielTypeStore();
const categorieStore = useMaterielCategorieStore();

await Promise.all([
  couleurStore.fetchCouleurs(),
  typeStore.fetchMaterielTypes(),
  categorieStore.fetchMaterielCategories(),
]);

const indexedCouleurs = computed(() => indexedData(couleurStore.liste));
const indexedTypes = computed(() =>
  groupedByData(
    typeStore.liste.slice().sort((a, b) => a.designation.localeCompare(b.designation)),
    "materiel_categorie_id",
  ),
);
const indexedCategories = computed(() => groupedByData(categorieStore.liste, "parent_id"));

const computedData = computed(() => {
  let data = [];

  const recursive = (categories, level) => {
    categories.forEach((c, index) => {
      data.push({
        ...c,
        triPrecedent: categories[index - 1]?.tri,
        triSuivant: categories[index + 1]?.tri,
        globalId: "c" + c.id,
        parentGlobalId: c.parent_id ? "c" + c.parent_id : null,
        estCategorie: true,
        level: level,
        tag: "tag",
      });

      if (indexedCategories.value[c.id]) recursive(indexedCategories.value[c.id], level + 1);

      indexedTypes.value[c.id]?.forEach((t) => {
        data.push({
          ...t,
          globalId: "t" + t.id,
          parentGlobalId: "c" + c.id,
          estCategorie: false,
          level: level + 1,
          tag: "shirt",
        });
      });
    });
  };

  recursive(
    categorieStore.liste.filter((c) => !c.parent_id),
    0,
  );
  return data;
});

// Catégories ayant au moins un enfant (sous-catégorie ou type) : seules
// celles-ci ont un toggle.
const parentsAffiches = computed(() => new Set(computedData.value.map((e) => e.parentGlobalId)));

// Catégories dépliées (par globalId) ; tout est replié au départ.
const deplies = ref(new Set());
const toggleLine = (globalId) =>
  deplies.value.has(globalId) ? deplies.value.delete(globalId) : deplies.value.add(globalId);

// Même logique que ParametreMaterielEmplacement : replier une catégorie masque
// ses descendants, pas la catégorie elle-même.
const ligneVisible = computed(() =>
  computedData.value.reduce((visible, e) => {
    visible[e.globalId] =
      e.parentGlobalId === null ||
      (visible[e.parentGlobalId] && deplies.value.has(e.parentGlobalId));
    return visible;
  }, {}),
);

const rowClass = (dataItem) => (ligneVisible.value[dataItem.globalId] ? "" : "d-none");

const { showModal, confirm } = useModalStore();
const { isSubmitting, submit } = useSubmit();
const notify = useNotification();

const ajoutCategorie = () => showModal({ component: "ModalMaterielCategorie", data: {} });
const ajoutType = () => showModal({ component: "ModalMaterielType", data: {} });
const update = (elem) =>
  showModal({
    component: elem.estCategorie ? "ModalMaterielCategorie" : "ModalMaterielType",
    data: { ...elem },
  });

const move = (categorie, tri) =>
  submit(
    () => categorieStore.moveMaterielCategorie(categorie.id, tri),
    "Erreur lors du déplacement de la catégorie",
  );

const remove = async (elem) => {
  const designation = elem.estCategorie ? "cette catégorie" : "ce type";
  if (
    !(await confirm(
      `Voulez-vous vraiment supprimer ${designation} ?`,
      "Attention, la suppression de cet élément est irréversible !",
    ))
  ) {
    return;
  }
  const { ok } = await submit(
    () =>
      (elem.estCategorie ? categorieStore.removeMaterielCategorie : typeStore.removeMaterielType)(
        elem.id,
      ),
    "Erreur lors de la suppression",
  );
  if (ok) {
    notify.success(elem.estCategorie ? "Catégorie supprimée." : "Type supprimé.");
  }
};

const fields = [
  { title: "Designation", slot: "type" },
  { title: "Couleur", slot: "couleur" },
  { title: "Attribuable", type: Boolean, key: "est_attribuable" },
  { title: "Taille", type: Boolean, key: "est_taillee" },
  { title: "Numéroté", type: Boolean, key: "est_numerote" },
  { title: "Actif", type: Boolean, key: "statut" },
  { title: "Actions", slot: "actions" },
];
</script>

<template>
  <base-card title="Catégories et type de matériel">
    <template #header>
      <div>
        <button type="button" class="btn btn-primary me-2" @click="ajoutCategorie">
          Ajouter une catégorie
        </button>
        <button type="button" class="btn btn-primary" :selectable="true" @click="ajoutType">
          Ajouter un type de matériel
        </button>
      </div>
    </template>
    <template #body-table>
      <base-table
        :selectable="true"
        select-key="globalId"
        :data="computedData"
        :fields="fields"
        :row-class="rowClass"
        no-data="Aucune catégorie"
      >
        <template #type="{ rowData }">
          <div :style="{ 'padding-left': rowData.level * 25 + 'px' }">
            <font-awesome-icon
              v-if="rowData.estCategorie"
              v-tooltip.bottom="deplies.has(rowData.globalId) ? 'Masquer' : 'Afficher'"
              :icon="['fas', deplies.has(rowData.globalId) ? 'angle-down' : 'angle-right']"
              class="me-1"
              :class="{ invisible: !parentsAffiches.has(rowData.globalId) }"
              @click.stop="toggleLine(rowData.globalId)"
            />
            <font-awesome-icon
              v-if="!rowData.estCategorie"
              class="me-2"
              :icon="['fas', rowData.tag]"
            />
            <tag-couleur
              v-if="rowData.estCategorie"
              class="ms-2"
              :couleur="indexedCouleurs[rowData.couleur_id]"
            >
              {{ rowData.designation }}
            </tag-couleur>
            <template v-else>{{ rowData.designation }}</template>
          </div>
        </template>
        <template #couleur="{ rowData }">
          <template v-if="rowData.estCategorie">
            <tag-couleur :couleur="indexedCouleurs[rowData.couleur_id]"> A </tag-couleur>
            {{ indexedCouleurs[rowData.couleur_id]?.nom }}
          </template>
        </template>
        <template #actions="{ rowData }">
          <template v-if="rowData.estCategorie">
            <button
              aria-label="Monter"
              :disabled="isSubmitting || !rowData.triPrecedent"
              type="button"
              class="btn btn-outline-primary border-0"
              @click="move(rowData, rowData.triPrecedent)"
            >
              <font-awesome-icon :icon="['fas', 'arrow-up']" />
            </button>
            <button
              aria-label="Descendre"
              :disabled="isSubmitting || !rowData.triSuivant"
              type="button"
              class="btn btn-outline-primary border-0"
              @click="move(rowData, rowData.triSuivant)"
            >
              <font-awesome-icon :icon="['fas', 'arrow-down']" />
            </button>
          </template>
          <button
            aria-label="Modifier"
            type="button"
            class="btn btn-outline-primary border-0"
            @click="update(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
          <button
            aria-label="Supprimer"
            :disabled="isSubmitting"
            type="button"
            class="btn btn-outline-danger border-0"
            @click="remove(rowData)"
          >
            <font-awesome-icon :icon="['far', 'trash-alt']" />
          </button>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
