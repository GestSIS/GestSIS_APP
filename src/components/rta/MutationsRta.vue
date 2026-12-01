<script setup>
import { computed, ref, watchEffect } from "vue";
import { useNotification } from "../../composables/useNotification.js";
import { useRtaStore } from "../../stores/rta/Rta.js";
import { useLocaliteStore } from "../../stores/common/Localite.js";
import { useGroupeStore } from "../../stores/groupe/Groupe.js";
import { useFonctionStore } from "../../stores/sapeur/Fonction.js";
import { useAuthStore } from "../../stores/auth/Auth.js";
import { useSubmit } from "../../composables/useSubmit.js";

const authStore = useAuthStore();
const rtaStore = useRtaStore();
const localiteStore = useLocaliteStore();
const groupeStore = useGroupeStore();
const fonctionStore = useFonctionStore();
const notify = useNotification();

const loadError = ref(null);
localiteStore.fetchLocalites();
fonctionStore.fetchFonctions();
groupeStore.fetchGroupes();
rtaStore
  .fetchReferenceGestSis()
  .catch(
    (err) => (loadError.value = err?.message ?? "Erreur lors de la récupération des données RTA"),
  );
rtaStore
  .fetchReferenceRta()
  .catch(
    (err) => (loadError.value = err?.message ?? "Erreur lors de la récupération des données RTA"),
  );

const maxNbNumero = 3;
const unselected = ref({});
const { errors, isSubmitting, submit } = useSubmit();

const reference = computed(() =>
  rtaStore.reference.map((f) => ({
    ...f,
    numeros: f.numeros.map((n) => ({ ...n, numero: formatNumero(n.numero) })),
    fonction: f?.fonction || "",
  })),
);
const activeSisData = computed(() =>
  authStore.organisations.find((s) => s.id == authStore.organisation.activeId),
);

const formatNumero = (numero) => {
  const num = numero.replaceAll(" ", "");
  if (num.length === 10) {
    return `+41 ${num.slice(1, 3)} ${num.slice(3, 6)} ${num.slice(6, 8)} ${num.slice(8)}`;
  }
  if (num.length === 12) {
    return `${num.slice(0, 3)} ${num.slice(3, 5)} ${num.slice(5, 8)} ${num.slice(8, 10)} ${num.slice(10)}`;
  }
  return numero;
};
const actuel = computed(() =>
  rtaStore.actuel
    .map((s) => ({
      ...s,
      localite: localiteStore.liste.find((l) => l.id == s.localite_id)?.designation,
      fonction: fonctionStore.liste.find((f) => f.id == s.fonction_id)?.nom ?? "",
      sapeur_id: s.id,
      numeros: s.telephones.map((t) => ({
        numero: formatNumero(t.numero),
        type: t.telephone_type_id === 1 ? "Privé" : t.telephone_type_id === 2 ? "Prof" : "Mobile",
        tri: t.priorite,
      })),
      groupes: s.groupes
        .map((id) => groupeStore.liste.find((g) => g.id == id))
        .filter((g) => g?.type == 1 && g.no != null)
        .map((g) => ({ no: g.no.toString(), designation: g.designation })),
    }))
    .map((s) => {
      const groupes = s.groupes.slice(0);
      groupes.sort((a, b) => a.no - b.no);
      return {
        ...s,
        groupes: groupes.map((g) => ({ ...g, no: g.no.toString() })),
      };
    })
    .filter((s) => s.groupes.length > 0),
);

// Sapeurs faisant partie d'un groupe RTA mais sans aucun numéro de téléphone.
// Ils ne sont pas alarmables : on ne les transmet pas au RTA. S'ils sont encore
// dans la base RTA, ils apparaissent comme supprimés et en sont retirés au transfert.
const sapeursSansNumero = computed(() =>
  actuel.value
    .filter((s) => s.numeros.length === 0)
    .sort((a, b) => a.nom_prenom.localeCompare(b.nom_prenom)),
);
const sansNumeroIds = computed(() => new Set(sapeursSansNumero.value.map((s) => s.sapeur_id)));
const actuelTransmissible = computed(() =>
  actuel.value.filter((s) => !sansNumeroIds.value.has(s.sapeur_id)),
);

const mutations = computed(() => {
  const referenceIds = new Set(reference.value.map((s) => s.sapeur_id));
  const actuelIds = new Set(actuelTransmissible.value.map((s) => s.sapeur_id));
  const potentielModifieIds = new Set([...referenceIds].filter((id) => actuelIds.has(id)));

  const sapeurCompare = (a, b) => a.nom_prenom.localeCompare(b.nom_prenom);

  const ajoutes = actuelTransmissible.value
    .filter((s) => !referenceIds.has(s.sapeur_id))
    .map((s) => ({
      ...s,
      statut: "ajoute",
      changements: {},
    }))
    .sort(sapeurCompare);
  const supprimes = reference.value
    .filter((s) => !actuelIds.has(s.sapeur_id))
    .map((s) => ({
      ...s,
      statut: "supprime",
      sansNumero: sansNumeroIds.value.has(s.sapeur_id),
      changements: {},
    }))
    .sort(sapeurCompare);
  const modifies = actuelTransmissible.value
    .filter((s) => potentielModifieIds.has(s.sapeur_id))
    .map((s) => {
      let modifie = false;

      const referenceModifie = reference.value.find((s2) => s2.sapeur_id == s.sapeur_id);
      const fields = ["nom", "prenom", "fonction", "localite", "adresse", "date_naissance"];
      let changements = {};
      // Fields
      fields.forEach((f) => {
        if (s[f] != referenceModifie[f]) {
          changements[f] = true;
          modifie = true;
        }
      });

      // Groupes
      const referenceGroupes = new Set(referenceModifie.groupes.map((g) => g.no));
      const actuelGroupes = new Set(s.groupes.map((g) => g.no));

      const groupesAjoute = s.groupes.map((g) => g.no).filter((g) => !referenceGroupes.has(g));
      const groupesSupprime = referenceModifie.groupes
        .map((g) => g.no)
        .filter((g) => !actuelGroupes.has(g));

      const groupesReference = new Map(referenceModifie.groupes.map((g) => [g.no, g.description]));
      const groupesModifie = s.groupes.filter(
        (g) => groupesReference.has(g.no) && groupesReference.get(g.no) !== g.description,
      );

      if (groupesAjoute.length > 0 || groupesSupprime.length > 0 || groupesModifie.length > 0) {
        modifie = true;
      }

      changements = {
        ...changements,
        groupesAjoute,
        groupesModifie,
        groupesSupprime,
      };

      const groupes = [
        ...s.groupes,
        ...referenceModifie.groupes.filter((g) => groupesSupprime.includes(g.no)),
      ];

      // RTA Numéros
      const oldNumeros = new Set(referenceModifie.numeros.map((n) => n.numero));
      const currentNumeros = new Set(s.numeros.map((n) => n.numero));

      const numeros = [
        ...s.numeros.map((n) => (oldNumeros.has(n.numero) ? n : { ...n, added: true })),
        ...referenceModifie.numeros
          .filter((n) => !currentNumeros.has(n.numero))
          .map((n) => ({ ...n, removed: true })),
      ];

      if (numeros.some((n) => n.added || n.removed)) {
        modifie = true;
      }

      changements = {
        ...changements,
        modifie,
        numeros,
      };

      return { ...s, groupes, statut: "modifie", changements };
    })
    .filter((m) => m.changements.modifie)
    .sort(sapeurCompare);

  return [...ajoutes, ...modifies, ...supprimes];
});

const nbNumero = computed(() => {
  const numCount = mutations.value.map((s) => s.changements?.numeros?.length ?? s.numeros.length);
  return numCount.length > 0 ? Math.max(...numCount) : 0;
});
const nbGroupes = computed(() => {
  const numCount = mutations.value.map((s) => s.groupes.length);
  return numCount.length > 0 ? Math.max(...numCount) : 0;
});

watchEffect(() => {
  unselected.value = {
    ...mutations.value
      .map((m) => ({ [m.sapeur_id]: false }))
      .reduce((a, b) => ({ ...a, ...b }), {}),
    ...unselected.value,
  };
});

// `unselected` est inversé : true = sapeur exclu de la mutation
const allSelected = computed(() => mutations.value.every((m) => !unselected.value[m.sapeur_id]));
const noneSelected = computed(() => mutations.value.every((m) => unselected.value[m.sapeur_id]));

const switchAll = (valeur) => {
  mutations.value.forEach((m) => (unselected.value[m.sapeur_id] = !valeur.target.checked));
};

const mutate = async () => {
  const sis = activeSisData.value.nom;

  if (mutations.value.length === 0) {
    notify.alert("Aucune mutation détectée entre la base RTA et les données actuelles");
    return;
  }
  if (!Object.values(unselected.value).some((v) => v === false)) {
    notify.alert("Aucun sapeur sélectionné pour la mutation RTA");
    return;
  }

  const data = {
    sis,
    sapeurs: [
      ...reference.value.filter((s) => (unselected.value[s.sapeur_id] ?? false) === true),
      ...actuelTransmissible.value.filter(
        (s) => (unselected.value[s.sapeur_id] ?? false) === false,
      ),
    ],
  };

  await submit(
    () => rtaStore.updateReferenceRta(data),
    "Une erreur s'est produite lors du transfert",
    "Mutation transmise avec succès",
  );
};
</script>

<template>
  <div v-if="loadError" class="alert alert-danger" role="alert">
    {{ loadError }}
  </div>
  <base-card title="Mutations" body-class="pb-0">
    <template #body>
      <div class="row g-3 align-items-center mb-3">
        <div class="alert alert-primary" role="alert">
          La nouvelle intégration avec GestionRTA-Jura ne nécessite plus d'identifiants. Vous pouvez
          désormais choisir qui est autorisé à effectuer des mutations RTA dans
          <em>configurations > droits et rôles</em>. Vous verrez ainsi un nouveau groupe de
          permissions spécifique pour le RTA.
        </div>
        <div v-if="sapeursSansNumero.length" class="alert alert-warning" role="alert">
          <p class="mb-1">
            Les sapeurs suivants font partie d'un groupe RTA mais n'ont aucun numéro de téléphone.
            Ils ne sont ainsi pas alarmables par le CET et seront retirés de la base RTA lors du
            transfert :
          </p>
          <ul class="mb-0">
            <li v-for="s in sapeursSansNumero" :key="s.sapeur_id">
              <router-link :to="{ name: 'sapeur-details', params: { id: s.sapeur_id } }">
                {{ s.nom_prenom }}
              </router-link>
            </li>
          </ul>
        </div>
        <button
          :disabled="isSubmitting"
          type="button"
          class="col-auto btn btn-primary"
          @click="mutate"
        >
          Transfert RTA
        </button>
        <a
          href="https://gestionrta-jura.ch"
          target="_blank"
          rel="noopener noreferrer"
          class="col-auto btn btn-link"
          @click="mutate"
        >
          gestionrta-jura.ch
        </a>
      </div>
    </template>
    <template #body-table>
      <table class="table table-sm" cellspacing="0">
        <thead>
          <tr>
            <th class="text-center">
              <div class="d-flex justify-content-center">
                <base-checkbox
                  :model-value="allSelected"
                  :indeterminate.prop="!allSelected && !noneSelected"
                  aria-label="Tout sélectionner"
                  @change="switchAll"
                />
              </div>
            </th>
            <th>Nom Prénom</th>
            <th>Date de naissance</th>
            <th>Localité</th>
            <th>Adresse</th>
            <th>Fonction</th>
            <th v-for="i in nbNumero" :key="'num-' + i">Numéro {{ i }}</th>
            <th v-for="i in nbGroupes" :key="'grp' + i">Grp{{ i }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!mutations.length">
            <td></td>
            <td colspan="5">
              Aucun changement détecté entre la base RTA et les données actuelles.
            </td>
          </tr>
          <tr
            v-for="e in mutations"
            :key="e.sapeur_id"
            :class="{
              'table-success': e.statut == 'ajoute',
              'table-danger': e.statut == 'supprime',
            }"
          >
            <td class="text-center">
              <div class="d-flex justify-content-center">
                <base-checkbox
                  v-model="unselected[e.sapeur_id]"
                  :false-value="true"
                  :true-value="false"
                  aria-label="Sélectionner"
                />
              </div>
            </td>
            <td
              :class="{
                'text-warning': e.changements.nom || e.changements.prenom,
              }"
            >
              {{ e.nom_prenom }}
              <span v-if="e.sansNumero" class="badge text-bg-danger ms-1">Sans numéro</span>
            </td>
            <td
              :class="{
                'text-warning': e.changements.date_naissance,
              }"
            >
              {{ new Date(e.date_naissance).toLocaleDateString("fr-CH") }}
            </td>
            <td
              :class="{
                'text-warning': e.changements.localite,
              }"
            >
              {{ e.localite }}
            </td>
            <td
              :class="{
                'text-warning': e.changements.adresse,
              }"
            >
              {{ e.adresse }}
            </td>
            <td
              :class="{
                'text-warning': e.changements.fonction,
              }"
            >
              {{ e.fonction }}
            </td>
            <td
              v-for="(n, i) in (e.changements?.numeros ?? e.numeros).slice(0, maxNbNumero)"
              :key="'n-' + n + '-' + i"
              :class="{
                'text-success': e.statut == 'modifie' && n.added,
                'text-danger': e.statut == 'modifie' && n.removed,
              }"
            >
              {{ n.numero }}
            </td>
            <td
              v-for="n in nbNumero - (e.changements?.numeros ?? e.numeros).length"
              :key="'n-comp-' + n"
            ></td>
            <td
              v-for="g in e.groupes"
              :key="'g-' + g.no"
              :class="{
                'text-success': e.statut == 'modifie' && e.changements.groupesAjoute.includes(g.no),
                'text-warning':
                  e.statut == 'modifie' && e.changements.groupesModifie.includes(g.no),
                'text-danger':
                  e.statut == 'modifie' && e.changements.groupesSupprime.includes(g.no),
              }"
            >
              {{ g.no }}
            </td>
            <td v-for="g in nbGroupes - e.groupes.length" :key="'g-comp-' + g"></td>
          </tr>
        </tbody>
      </table>
    </template>
  </base-card>
</template>
