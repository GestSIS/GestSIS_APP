<script setup>
import { computed, ref, useTemplateRef } from "vue";
import EditableTree from "/src/components/editable_tree/EditableTree.vue";
import { useSapeurStore } from "../../stores/sapeur/Sapeur.js";
import { useGroupeStore } from "../../stores/groupe/Groupe.js";
import { useNotification } from "../../composables/useNotification.js";

const notify = useNotification();

const sapeurStore = useSapeurStore();
const groupeStore = useGroupeStore();

const { editMode } = defineProps({
  editMode: {
    type: Boolean,
    default: false,
  },
});
const emit = defineEmits(["selected"]);

const active = ref(null);
const types = {
  groupe: {
    icon: ["fas", "sitemap"],
  },
  groupeInter: {
    icon: ["fas", "fire"],
    color: "#f39c12",
  },
  groupeInactif: {
    icon: ["fas", "sitemap"],
    color: "#bdc3c7",
  },
};
const tree = ref([
  {
    id: "g",
    type: "groupe",
    label: "Groupes",
    children: [],
  },
]);

const groupes = computed(() => groupeStore.liste);
const groupeTree = computed(() => {
  const groupFilter = (parentId) => (g) => g.parent_id == parentId;
  const sapeurMapping = (s) => {
    const sapeur = sapeurStore.liste.find((sap) => sap.id == s.sapeur_id) || {
      nom: "Ancien",
      prenom: "Sapeur",
      civilite: 1,
      id: s.sapeur_id,
    };
    return {
      id: s.sapeur_id,
      key: `s-${s.sapeur_id}`,
      label: sapeur.nom_prenom,
      type: "sapeur",
    };
  };
  const groupeMapping = (g) => ({
    label:
      (g.no ? `${g.no} ${g.designation}` : g.designation) +
      (g.sapeur_ids.length ? ` (${g.sapeur_ids.length})` : ""),
    type: g.type == 0 ? "groupe" : "groupeInter",
    id: g.id,
    key: `g-${g.id}`,
    tri: g.tri,
    children: [
      ...groupeStore.liste.filter(groupFilter(g.id)).map(groupeMapping),
      ...g.sapeur_ids.map(sapeurMapping).sort((a, b) => a.label.localeCompare(b.label)),
    ],
  });

  return groupeStore.liste.filter(groupFilter(null)).map(groupeMapping);
});

tree.value.children = groupeTree.value;

const selected = (elem) => {
  active.value = elem;
  emit("selected", elem);
};

const deplacerGroupe = (payload) =>
  groupeStore
    .updateGroupe(payload)
    .catch((err) => notify.alert(err?.message || "Erreur lors du déplacement du groupe."));

const left = (node) => {
  const groupe = groupes.value.find((g) => g.id == node.data.id);
  if (!groupe) return;

  // On ne change que parent_id
  const parent = groupes.value.find((g) => g.id == groupe.parent_id);
  if (!parent) return;
  deplacerGroupe({
    groupeId: groupe.id,
    data: {
      ...groupe,
      parent_id: parent.parent_id,
    },
  });
};
const right = (node) => {
  const groupe = groupes.value.find((g) => g.id == node.data.id);
  if (!groupe) return;

  // On ne change que parent_id
  const groupesOfSameLevel = groupes.value
    .filter((g) => g.parent_id == groupe.parent_id)
    .filter((g) => g.tri < groupe.tri);
  const previousGroupe = groupesOfSameLevel[groupesOfSameLevel.length - 1];
  if (!previousGroupe) return;
  deplacerGroupe({
    groupeId: groupe.id,
    data: {
      ...groupe,
      parent_id: previousGroupe.id,
    },
  });
};
const up = (node) => {
  // Lu depuis le getter `avecPosition` (même source que les boutons de
  // PageOrganisation.vue) plutôt que du flag transmis par l'arbre, qui peut
  // être obsolète après un précédent déplacement.
  const groupe = groupeStore.avecPosition.find((g) => g.id == node.data.id);
  if (!groupe) return;

  if (groupe.isFirstOfLevel) {
    // Premier de son niveau : on change parent_id uniquement
    const parent = groupes.value.find((g) => g.id == groupe.parent_id);
    if (!parent) return;
    const groupesOfSameLevelAsParent = groupes.value
      .filter((g) => g.parent_id == parent.parent_id)
      .filter((g) => g.tri < parent.tri);
    const previousParentGroupe = groupesOfSameLevelAsParent[groupesOfSameLevelAsParent.length - 1];
    if (!previousParentGroupe) return;
    deplacerGroupe({
      groupeId: groupe.id,
      data: {
        ...groupe,
        parent_id: previousParentGroupe.id,
      },
    });
  } else {
    // On échange tri avec l'autre élément adjacent
    const groupeTri = groupe.tri;
    const groupesAvant = groupes.value
      .filter((g) => g.parent_id == groupe.parent_id)
      .filter((g) => g.tri < groupe.tri);
    const previousGroupe = groupesAvant[groupesAvant.length - 1];
    if (!previousGroupe) return;
    deplacerGroupe({
      groupeId: groupe.id,
      data: {
        ...groupe,
        tri: previousGroupe.tri,
      },
    });
    deplacerGroupe({
      groupeId: previousGroupe.id,
      data: {
        ...previousGroupe,
        tri: groupeTri,
      },
    });
  }
};
const down = (node) => {
  // Lu depuis le getter `avecPosition` (même source que les boutons de
  // PageOrganisation.vue) plutôt que du flag transmis par l'arbre, qui peut
  // être obsolète après un précédent déplacement.
  const groupe = groupeStore.avecPosition.find((g) => g.id == node.data.id);
  if (!groupe) return;

  if (groupe.isLastOfLevel) {
    // FIXME: problème lorsque le groupe parent n'a pas de groupe suivant direct
    // On change parent_id uniquement
    let nextParentGroupe = null;
    let groupeId = groupe.parent_id;
    while (!nextParentGroupe) {
      const parent = groupes.value.find((g) => g.id == groupeId);
      if (!parent) return;
      const groupesOfSameLevelAsParent = groupes.value
        .filter((g) => g.parent_id == parent.parent_id)
        .filter((g) => g.tri > parent.tri);
      nextParentGroupe = groupesOfSameLevelAsParent[0];
      groupeId = parent.parent_id;
    }

    deplacerGroupe({
      groupeId: groupe.id,
      data: {
        ...groupe,
        parent_id: nextParentGroupe.id,
      },
    });
  } else {
    // On échange tri avec l'autre élément adjacent
    const groupeTri = groupe.tri;
    const groupesApres = groupes.value
      .filter((g) => g.parent_id == groupe.parent_id)
      .filter((g) => g.tri > groupe.tri);
    const nextGroupe = groupesApres[0];
    if (!nextGroupe) return;
    deplacerGroupe({
      groupeId: groupe.id,
      data: {
        ...groupe,
        tri: nextGroupe.tri,
      },
    });
    deplacerGroupe({
      groupeId: nextGroupe.id,
      data: {
        ...nextGroupe,
        tri: groupeTri,
      },
    });
  }
};

const treeRef = useTemplateRef("tree");
const contract = () => treeRef.value.contract();
const expand = () => treeRef.value.expand();

defineExpose({
  expand,
  contract,
  up,
  down,
  left,
  right,
});
</script>

<template>
  <editable-tree
    ref="tree"
    :tree="groupeTree"
    :types="types"
    :selectable="true"
    :active="active"
    @selected="selected"
  >
    <template v-if="editMode" #default="{ node }">
      <div v-if="node.data.type == 'groupe' || node.data.type == 'groupeInter'">
        <button v-if="!node.isRoot" class="btn btn-sm pt-0 pb-0" @click.prevent="left(node)">
          ←
        </button>
        <button
          v-if="!node.isFirstOfLevel"
          class="btn btn-sm pt-0 pb-0"
          @click.prevent="right(node)"
        >
          →
        </button>
        <button v-if="!node.isFirst" class="btn btn-sm pt-0 pb-0" @click.prevent="up(node)">
          ↑
        </button>
        <button v-if="!node.isLast" class="btn btn-sm pt-0 pb-0" @click.prevent="down(node)">
          ↓
        </button>
      </div>
    </template>
  </editable-tree>
</template>
