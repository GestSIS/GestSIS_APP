<script setup>
import { ref, useTemplateRef, watch } from "vue";

// Sélection de fichier : le v-model contient le File choisi (tableau avec `multiple`),
// ou null. label, error, size, accept, slots… sont ceux de BaseInput.
const model = defineModel({ type: [File, Array], default: null });
const { multiple } = defineProps({
  multiple: { type: Boolean, default: false },
});

// Valeur texte de l'<input> (chemin fictif du navigateur) : la remettre à "" vide le champ
const path = ref("");

const onChange = (event) => {
  const files = [...event.target.files];
  model.value = multiple ? files : (files[0] ?? null);
};

// Modèle remis à null (ou vide) par le parent : on vide aussi le champ affiché
watch(model, (value) => {
  if (!value || value.length === 0) {
    path.value = "";
  }
});

const input = useTemplateRef("input");
const focus = () => {
  input.value.focus();
};

defineExpose({ focus });
</script>

<template>
  <base-input ref="input" v-model="path" type="file" :multiple="multiple" @change="onChange">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </base-input>
</template>
