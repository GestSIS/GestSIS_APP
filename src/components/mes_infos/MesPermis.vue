<script setup>
import { useBaseDataStore } from "../../stores/common/BaseData";
import { useMesInfosStore } from "../../stores/mesinfos/MesInfos";
import PermisIcon from "../sapeur/PermisIcon.vue";
import { computed } from "vue";

const baseDataStore = useBaseDataStore();
const infosStore = useMesInfosStore();

await Promise.all([baseDataStore.fetchPermisType(), infosStore.fetchMesPermis()]);

const listPermisType = computed(() => baseDataStore.permisTypes);
const activeSapeurPermis = computed(() => infosStore.permis);
const permisData = computed(() => {
  let permisData = Object.fromEntries(
    listPermisType.value.map((p) => [
      p.id,
      {
        id: p.id,
        type: p.type,
        date: null,
      },
    ]),
  );
  activeSapeurPermis.value.forEach((p) => {
    permisData[p.permis_type_id] = {
      ...permisData[p.permis_type_id],
      date: p.date,
    };
  });
  return Object.values(permisData);
});

const fields = [
  {
    title: "Permis",
    slot: "logo",
    key: "type",
    columnClass: "col-1 text-end align-middle",
  },
  {
    key: "type",
    columnClass: "col-1 align-middle",
  },
  {
    title: "date",
    key: "date",
    columnClass: "align-middle",
    type: Date,
  },
];
</script>

<template>
  <base-card title="Permis de conduire">
    <template #body-table>
      <base-table :fields="fields" :data="permisData" :selectable="true" no-data="Aucun permis">
        <template #head>
          <tr>
            <th colspan="2" class="text-center">Permis</th>
            <th>Date</th>
          </tr>
        </template>
        <template #logo="{ rowData }">
          <font-awesome-icon
            v-if="rowData.type.toLowerCase().includes('118')"
            class="text-danger"
            style="font-size: 1.7em"
            :icon="['fab', 'gripfire']"
          />
          <permis-icon :type="rowData.type" />
        </template>
      </base-table>
    </template>
  </base-card>
</template>
