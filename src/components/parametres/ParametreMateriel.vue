<script setup>
import { useMaterielStore } from "../../stores/intervention/Materiel.js";
import { useMaterielTypeStore } from "../../stores/materiel/Type.js";
import { useModalStore } from "../../stores/common/Modal.js";
import { useHasPermission } from "../../composables/useHasPermission.js";
import { useSubmit } from "../../composables/useSubmit.js";
import permissions from "../../composables/permissions.js";

const materielStore = useMaterielStore();
const typeStore = useMaterielTypeStore();
await materielStore.fetchMateriels();

const hasEditPermission = useHasPermission(permissions.MATERIEL.CONFIG);

const fields = [
  { title: "Désignation", key: "designation" },
  { title: "Catégorie", key: "categorie" },
  { title: "Saisie des heures", key: "a_heures_utilisation", type: Boolean },
  ...(hasEditPermission.value ? [{ title: "Actions", slot: "actions" }] : []),
];

const { showModal } = useModalStore();
const { isSubmitting, submit } = useSubmit();

// Types complets : la liste ci-dessus n'a qu'une partie des champs, et le store des types ne se
// recharge plus une fois qu'un type y a été ajouté
const openType = async (getData) => {
  const { ok } = await submit(
    () => typeStore.fetchMaterielTypes(),
    "Erreur lors du chargement des types de matériel",
  );
  if (ok) {
    showModal({
      component: "ModalMaterielType",
      data: getData(),
      callback: () => materielStore.fetchMateriels(),
    });
  }
};
const ajouter = () => openType(() => ({ disponible_intervention: true }));
const modifier = ({ id }) =>
  openType(() => ({ ...typeStore.liste.find((type) => type.id === id) }));
</script>

<template>
  <base-card title="Matériel disponible en intervention">
    <template #header>
      <button
        v-if="hasEditPermission"
        :disabled="isSubmitting"
        type="button"
        class="btn btn-primary btn-sm"
        @click="ajouter"
      >
        Ajouter
      </button>
    </template>
    <template #body>
      <p class="mb-0">
        Pour proposer un type de matériel existant, cocher « Disponible en intervention » dans la
        configuration du module matériel.
      </p>
    </template>
    <template #body-table>
      <base-table
        :data="materielStore.liste"
        :fields="fields"
        no-data="Aucun matériel disponible en intervention"
        :selectable="true"
      >
        <template #actions="{ rowData }">
          <button
            aria-label="Modifier"
            :disabled="isSubmitting"
            type="button"
            class="btn btn-outline-primary border-0"
            @click="modifier(rowData)"
          >
            <font-awesome-icon :icon="['far', 'edit']" />
          </button>
        </template>
      </base-table>
    </template>
  </base-card>
</template>
