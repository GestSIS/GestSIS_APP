<script setup>
import { computed, ref } from "vue";
import { useUniteStore } from "../../stores/common/Unite.js";
import { TARIF_SECTION, UNITE, tarifLabel } from "../../tools/facturation.js";
import { formatNumber } from "../../tools/formatters.js";
import { indexedData } from "../../tools/index.js";

const { groupes } = defineProps({
  // Tarifs proposés, par section : [{ label, options }]
  groupes: { type: Array, required: true },
});
// Une position par prix du tarif choisi ; celles sans quantité ne sont pas ajoutées
const positions = defineModel({ type: Array, required: true });

const uniteStore = useUniteStore();
// Retrouvé si la personne change de type de position puis revient
const tarifId = ref(positions.value[0]?.tarifId ?? null);

const computedData = computed(() => {
  const unites = indexedData(uniteStore.liste);
  return {
    unites,
    // Arrondi aux 5 centimes, comme les lignes de la facture
    montants: positions.value.map((p) => formatNumber(Math.round(p.quantite * p.prix * 20) / 20)),
  };
});

const choisirTarif = (id) => {
  const tarif = groupes.flatMap((g) => g.options).find((t) => t.id === id);
  if (!tarif) {
    return;
  }
  const isUnique = tarif.composantes.length === 1;

  positions.value = tarif.composantes.map((c) => {
    // Un tarif divers à un seul prix est déjà nommé par le libellé de ce prix
    const isNomTarif = isUnique && tarif.section !== TARIF_SECTION.DIVERS;
    return {
      tarifId: tarif.id,
      composanteId: c.id,
      // Les prix d'un même tarif sont regroupés sous son nom
      titre: isUnique ? null : tarif.designation,
      designation: isNomTarif ? tarif.designation : c.designation,
      type_unite_id: c.type_unite_id,
      prix: c.prix,
      // Les heures et les km d'un tarif à plusieurs prix sont à saisir
      quantite: isUnique || [UNITE.PIECE, UNITE.FORFAIT].includes(c.type_unite_id) ? 1 : "",
    };
  });
};
</script>

<template>
  <base-select
    v-model="tarifId"
    label="Tarif"
    placeholder="Choisir un tarif"
    required
    :grouped-options="groupes"
    :formatter="(tarif) => tarifLabel(tarif, computedData.unites)"
    class="mb-3"
    @update:model-value="choisirTarif"
  />
  <template v-if="positions.length">
    <div class="table-responsive">
      <table class="table table-sm mb-0">
        <thead>
          <tr>
            <th>Désignation</th>
            <th>Quantité</th>
            <th>Prix</th>
            <th class="text-end">Montant</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(position, i) in positions" :key="position.composanteId">
            <td>
              <base-input
                v-model="position.designation"
                aria-label="Désignation"
                maxlength="255"
                required
              />
            </td>
            <td class="quantite">
              <base-input
                v-model="position.quantite"
                :aria-label="`Quantité : ${position.designation}`"
                type="number"
                min="0.01"
                max="999999.99"
                step="0.01"
              >
                <template
                  v-if="computedData.unites[position.type_unite_id]?.abreviation"
                  #append-text
                >
                  {{ computedData.unites[position.type_unite_id].abreviation }}
                </template>
              </base-input>
            </td>
            <td class="quantite">
              <base-input
                v-model="position.prix"
                :aria-label="`Prix : ${position.designation}`"
                type="number"
                min="-999999.99"
                max="999999.99"
                step="0.01"
                required
              />
            </td>
            <td class="text-end align-middle">{{ computedData.montants[i] }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="positions.length > 1" class="small text-body-secondary">
      Un prix sans quantité n'est pas ajouté.
    </p>
  </template>
</template>

<style scoped>
.quantite {
  width: 9rem;
}
</style>
