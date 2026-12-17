import { createRouter, createWebHashHistory } from "vue-router";
import Public from "../pages/PagePublic.vue";
import Home from "../pages/PageHome.vue";
import permissions from "../composables/permissions.js";
import { useAuthStore } from "../stores/auth/Auth.js";

import { TokenService } from "../services/StorageService.js";

import NProgress from "nprogress";
import { safeSessionStorage } from "../tools/storage.js";
import { useHasPermission } from "../composables/useHasPermission.js";

const redirect = async (to, from) => {
  const authStore = useAuthStore();
  const isLoggedIn = !!authStore.user;
  return {
    name: isLoggedIn ? "dashboard" : "login", // back to safety route //
    query: { redirectFrom: to.fullPath },
  };
};

const adminGuard = () => async (to, from) => {
  const authStore = useAuthStore();
  const isAdmin = authStore.admin;
  if (!isAdmin) {
    return { name: "accueil" };
  }
};

// Administrateur GestSIS, y compris pendant l'usurpation d'un compte
const adminOrImpersonatingGuard = () => async () => {
  const authStore = useAuthStore();
  if (!authStore.admin && !authStore.impersonating) {
    return { name: "accueil" };
  }
};

const permissionGuard =
  (...perms) =>
  async (to, from) => {
    if (!useHasPermission(perms).value) {
      return await redirect(to, from);
    }
  };

const sapeurGuard = () => async (to, from) => {
  const authStore = useAuthStore();
  const isSapeur = authStore.sapeurId != null;
  if (!isSapeur) {
    return await redirect(to, from);
  }
};

// Use when you want only admin to see te page and otherwise display a `en-travaux` page
const travauxGuard = () => async (to, from) => {
  const authStore = useAuthStore();
  const isAdmin = authStore.admin;
  if (!isAdmin) {
    return { name: "en-travaux" };
  }
};

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/login",
      name: "login",
      meta: { title: "Connexion", layout: "empty", public: true, onlyWhenLoggedOut: true },
      component: () => import("/src/pages/PageLogin.vue"),
    },
    {
      path: "/reset-mdp",
      name: "reset-password",
      meta: { title: "Réinitialisation du mot de passe", layout: "no-sidebar", public: true },
      component: () => import("/src/pages/PageResetPassword.vue"),
    },
    {
      path: "/mdp-oublie",
      name: "forgotten-password",
      meta: { title: "Mot de passe oublié", layout: "no-sidebar", public: true },
      component: () => import("/src/pages/PageForgottenPassword.vue"),
    },
    {
      path: "/register",
      name: "register",
      meta: { title: "Création de compte", layout: "empty", public: true, onlyWhenLoggedOut: true },
      component: () => import("/src/pages/PageRegister.vue"),
    },
    {
      path: "/inscription/:sisKey/:token",
      name: "inscription-recrue",
      meta: { title: "Inscription", layout: "empty", public: true },
      props: true,
      component: () => import("/src/pages/PageInscriptionRecrue.vue"),
    },
    {
      path: "/",
      name: "public",
      meta: { layout: "empty", public: true },
      component: Public,
    },
    {
      path: "/en-travaux",
      name: "en-travaux",
      meta: { title: "En travaux" },
      component: () => import("/src/pages/PageEnTravaux.vue"),
    },
    {
      path: "/accueil",
      name: "accueil",
      meta: { title: "Accueil" },
      component: Home,
    },
    {
      path: "/mes-infos",
      name: "mon-dashboard",
      meta: { title: "Mes infos" },
      component: () => import("/src/pages/PageMesInfos.vue"),
      beforeEnter: sapeurGuard(),
      children: [
        {
          path: "",
          name: "mes-infos",
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesInfos.vue"),
        },
        {
          path: "exercices",
          name: "mes-exercices",
          meta: { title: "Mes exercices" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesExercices.vue"),
        },
        {
          path: "interventions",
          name: "mes-interventions",
          meta: { title: "Mes interventions" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesInterventions.vue"),
        },
        {
          path: "absences",
          name: "mes-absences",
          meta: { title: "Mes absences" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesAbsences.vue"),
        },
        {
          path: "materiel",
          name: "mon-materiel",
          meta: { title: "Mon matériel" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MonMateriel.vue"),
        },
        {
          path: "travaux",
          name: "mes-travaux",
          meta: { title: "Ma fiche de travail" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesTravaux.vue"),
        },
        {
          path: "decomptes",
          name: "mes-decomptes",
          meta: { title: "Mes décomptes" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesDecomptes.vue"),
        },
        {
          path: "controles-medicaux",
          name: "mes-controles-medicaux",
          meta: { title: "Mes contrôles médicaux" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesControlesMedicaux.vue"),
        },
        {
          path: "cours",
          name: "mes-cours",
          meta: { title: "Mes cours" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesCours.vue"),
        },
        {
          path: "fonctions",
          name: "mes-fonctions",
          meta: { title: "Mes fonctions" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesFonctions.vue"),
        },
        {
          path: "grades",
          name: "mes-grades",
          meta: { title: "Mes grades" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesGrades.vue"),
        },
        {
          path: "groupes",
          name: "mes-groupes",
          meta: { title: "Mes groupes" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesGroupes.vue"),
        },
        {
          path: "mutations",
          name: "mes-mutations",
          meta: { title: "Mes mutations" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesMutations.vue"),
        },
        {
          path: "permis",
          name: "mes-permis",
          meta: { title: "Mes permis" },
          beforeEnter: sapeurGuard(),
          component: () => import("/src/components/mes_infos/MesPermis.vue"),
        },
      ],
    },
    {
      path: "/utilisateur",
      name: "utilisateur",
      meta: { title: "Paramètres utilisateur" },
      component: () => import("/src/pages/PageUser.vue"),
    },
    {
      path: "/dashboard",
      name: "dashboard",
      redirect: { name: "accueil" },
    },
    {
      path: "/sapeurs",
      name: "sapeurs",
      beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
      redirect: [{ name: "sapeur-index", params: { id: 0 } }],
      props: true,
    },
    {
      path: "/sapeurs/:id",
      name: "sapeur-index",
      meta: { title: "Sapeurs", pleineHauteur: true },
      beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
      component: () => import("/src/pages/PageSapeurs.vue"),
      props: true,
      children: [
        {
          path: "details",
          name: "sapeur-details",
          alias: ["/sapeurs/:id"],
          beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
          component: () => import("../components/sapeur/SapeurTabGeneral.vue"),
        },
        {
          path: "mutations",
          name: "sapeur-mutations",
          meta: { title: "Mutations" },
          beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
          component: () => import("../components/sapeur/SapeurMutations.vue"),
        },
        {
          path: "controles-medicaux",
          name: "sapeur-controles-medicaux",
          meta: { title: "Contrôles médicaux" },
          beforeEnter: permissionGuard(permissions.CONTROLE_MEDICAL.LECTURE),
          component: () => import("../components/sapeur/SapeurControlesMedicaux.vue"),
        },
        {
          path: "fonctions",
          name: "sapeur-fonctions",
          meta: { title: "Fonctions" },
          beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
          component: () => import("../components/sapeur/SapeurFonction.vue"),
        },
        {
          path: "cours",
          name: "sapeur-cours",
          meta: { title: "Cours" },
          beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
          component: () => import("../components/sapeur/SapeurCours.vue"),
        },
        {
          path: "promotions",
          name: "sapeur-promotions",
          meta: { title: "Promotions" },
          beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
          component: () => import("../components/sapeur/SapeurPromotion.vue"),
        },
        {
          path: "materiels",
          name: "sapeur-materiels",
          meta: { title: "Matériel" },
          beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
          component: () => import("../components/sapeur/SapeurMateriel.vue"),
        },
        {
          path: "organisation",
          name: "sapeur-organisation",
          meta: { title: "Organisation" },
          beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
          component: () => import("../components/sapeur/SapeurOrganisation.vue"),
        },
        {
          path: "permis",
          name: "sapeur-permis",
          meta: { title: "Permis" },
          beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
          component: () => import("../components/sapeur/SapeurPermis.vue"),
        },
        {
          path: "banque",
          name: "sapeur-banque",
          meta: { title: "Banque" },
          beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
          component: () => import("../components/sapeur/SapeurBanque.vue"),
        },
        {
          path: "exercices",
          name: "sapeur-exercices",
          meta: { title: "Exercices" },
          beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
          component: () => import("../components/sapeur/SapeurExercice.vue"),
        },
        {
          path: "interventions",
          name: "sapeur-interventions",
          meta: { title: "Interventions" },
          beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
          component: () => import("../components/sapeur/SapeurIntervention.vue"),
        },
      ],
    },
    {
      path: "/effectif",
      name: "effectif",
      meta: { title: "Effectif" },
      beforeEnter: permissionGuard(permissions.EFFECTIF.TOUT),
      component: () => import("/src/pages/PageEffectif.vue"),
    },
    {
      path: "/exercices/:id",
      meta: { title: "Exercice" },
      beforeEnter: permissionGuard(permissions.EXERCICE.LECTURE),
      props: true,
      component: () => import("/src/pages/PageExercice.vue"),
      children: [
        {
          path: "",
          name: "exercice-details",
          props: true,
          beforeEnter: permissionGuard(permissions.EXERCICE.LECTURE),
          component: () => import("../components/exercice/ExerciceTabGeneral.vue"),
        },
        {
          path: "presence",
          name: "exercice-presence",
          meta: { title: "Présences" },
          props: true,
          beforeEnter: permissionGuard(permissions.EXERCICE.LECTURE),
          component: () => import("../components/exercice/ExerciceTabSapeurs.vue"),
        },
        {
          path: "sms",
          name: "exercice-sms",
          meta: { title: "SMS" },
          props: true,
          beforeEnter: permissionGuard(permissions.EXERCICE.LECTURE),
          component: () => import("../components/exercice/ExerciceTabSms.vue"),
        },
      ],
    },
    {
      path: "/exercices",
      meta: { title: "Exercices & Séances" },
      beforeEnter: permissionGuard(permissions.EXERCICE.LECTURE),
      component: () => import("/src/pages/PageExercices.vue"),
      children: [
        {
          path: "",
          name: "exercices",
          beforeEnter: permissionGuard(permissions.EXERCICE.LECTURE),
          component: () => import("/src/components/exercice/ExerciceListe.vue"),
        },
        {
          path: "absences",
          name: "exercices-absences",
          meta: { title: "Absences" },
          beforeEnter: permissionGuard(permissions.EXERCICE.LECTURE),
          component: () => import("/src/components/exercice/ExerciceAbsences.vue"),
        },
      ],
    },
    {
      path: "/absences",
      meta: { title: "Absences" },
      beforeEnter: permissionGuard(permissions.ABSENCE.LECTURE),
      component: () => import("/src/pages/PageAbsences.vue"),
      children: [
        {
          path: "",
          name: "absences",
          beforeEnter: permissionGuard(permissions.ABSENCE.LECTURE),
          component: () => import("/src/components/absence/AbsenceDashboard.vue"),
        },
        {
          path: "liste",
          name: "absences-liste",
          meta: { title: "Liste" },
          beforeEnter: permissionGuard(permissions.ABSENCE.LECTURE),
          component: () => import("/src/components/absence/AbsenceListe.vue"),
        },
      ],
    },
    {
      path: "/cours",
      name: "cours",
      meta: { title: "Cours" },
      beforeEnter: permissionGuard(permissions.COURS.LECTURE),
      component: () => import("/src/pages/PageCours.vue"),
    },
    {
      path: "/fiche-travail",
      name: "fiche-travail",
      meta: { title: "Fiche de travail" },
      beforeEnter: permissionGuard(
        permissions.FICHE_TRAVAIL.LECTURE,
        permissions.FICHE_TRAVAIL.SAISIE_COMMUNE,
        permissions.FICHE_TRAVAIL.SAISIE_PERSO,
      ),
      component: () => import("/src/pages/PageTravaux.vue"),
    },
    {
      path: "/organisation",
      name: "organisation",
      meta: { title: "Organisation" },
      beforeEnter: permissionGuard(permissions.ORGANISATION.MODIFICATION),
      component: () => import("/src/pages/PageOrganisation.vue"),
    },
    {
      path: "/interventions/:id",
      meta: { title: "Intervention" },
      beforeEnter: permissionGuard(permissions.INTERVENTION.LECTURE),
      props: true,
      component: () => import("/src/pages/PageIntervention.vue"),
      children: [
        {
          path: "",
          name: "intervention-details",
          props: true,
          beforeEnter: permissionGuard(permissions.INTERVENTION.LECTURE),
          component: () => import("/src/components/intervention/InterventionTabGeneral.vue"),
        },
        {
          path: "resume",
          name: "intervention-resume",
          meta: { title: "Résumé" },
          props: true,
          beforeEnter: permissionGuard(permissions.INTERVENTION.LECTURE),
          component: () => import("/src/components/intervention/InterventionTabResume.vue"),
        },
        {
          path: "presence",
          name: "intervention-presence",
          meta: { title: "Présences" },
          props: true,
          beforeEnter: permissionGuard(permissions.INTERVENTION.LECTURE),
          component: () => import("/src/components/intervention/InterventionTabSapeurs.vue"),
        },
        {
          path: "journal",
          name: "intervention-journal",
          meta: { title: "Journal" },
          props: true,
          beforeEnter: permissionGuard(permissions.INTERVENTION.LECTURE),
          component: () => import("/src/components/intervention/InterventionTabJournal.vue"),
        },
        {
          path: "materiel-vehicule",
          name: "intervention-materiel-vehicule",
          meta: { title: "Matériels et véhicules" },
          props: true,
          beforeEnter: permissionGuard(permissions.INTERVENTION.LECTURE),
          component: () =>
            import("/src/components/intervention/InterventionTabMaterielVehicule.vue"),
        },
        {
          path: "facturation",
          name: "intervention-facturation",
          meta: { title: "Facturation" },
          props: true,
          beforeEnter: permissionGuard(permissions.FACTURE.LECTURE),
          component: () => import("/src/components/intervention/InterventionTabFacturation.vue"),
        },
      ],
    },
    {
      path: "/interventions",
      name: "interventions",
      meta: { title: "Interventions" },
      beforeEnter: permissionGuard(permissions.INTERVENTION.LECTURE),
      component: () => import("/src/pages/PageInterventions.vue"),
    },
    {
      path: "/factures/:id",
      name: "facture",
      meta: { title: "Facture" },
      beforeEnter: permissionGuard(permissions.FACTURE.LECTURE, permissions.COMPTABILITE.LECTURE),
      props: true,
      component: () => import("/src/pages/PageFacture.vue"),
    },
    {
      path: "/factures",
      name: "facturation",
      meta: { title: "Facturation" },
      beforeEnter: permissionGuard(permissions.FACTURE.LECTURE, permissions.COMPTABILITE.LECTURE),
      component: () => import("/src/pages/PageFactures.vue"),
      children: [
        {
          path: "",
          name: "factures",
          meta: { title: "Factures" },
          beforeEnter: permissionGuard(
            permissions.FACTURE.LECTURE,
            permissions.COMPTABILITE.LECTURE,
          ),
          component: () => import("/src/components/facturation/FacturationTabFactures.vue"),
        },
        {
          path: "a-facturer",
          name: "factures-a-facturer",
          meta: { title: "À facturer" },
          beforeEnter: permissionGuard(permissions.FACTURE.LECTURE),
          component: () => import("/src/components/facturation/FacturationTabAFacturer.vue"),
        },
      ],
    },
    {
      path: "/comptabilite",
      name: "comptabilite",
      meta: { title: "Comptabilité" },
      beforeEnter: permissionGuard(permissions.COMPTABILITE.LECTURE),
      component: () => import("/src/pages/PageComptabilite.vue"),
      children: [
        {
          path: "",
          name: "comptabilite-decompte",
          meta: { title: "Décomptes" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.LECTURE),
          component: () => import("/src/components/comptabilite/ComptabiliteTabDecomptes.vue"),
        },
        {
          path: "comptes",
          name: "comptabilite-compte",
          meta: { title: "Comptes" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.LECTURE),
          component: () => import("/src/components/comptabilite/ComptabiliteTabComptes.vue"),
        },
        {
          path: "exercices",
          name: "comptabilite-exercice",
          meta: { title: "Exercices et séances" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.LECTURE),
          component: () => import("/src/components/comptabilite/ComptabiliteTabExercice.vue"),
        },
        {
          path: "interventions",
          name: "comptabilite-intervention",
          meta: { title: "Interventions" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.LECTURE),
          component: () => import("/src/components/comptabilite/ComptabiliteTabIntervention.vue"),
        },
        {
          path: "cours",
          name: "comptabilite-cours",
          meta: { title: "Cours" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.LECTURE),
          component: () => import("/src/components/comptabilite/ComptabiliteTabCours.vue"),
        },
        {
          path: "travaux",
          name: "comptabilite-travaux",
          meta: { title: "Fiches de travail" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.LECTURE),
          component: () => import("/src/components/comptabilite/ComptabiliteTabTravaux.vue"),
        },
        {
          path: "annuel",
          name: "comptabilite-annuel",
          meta: { title: "Indemnités et frais annuels" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.LECTURE),
          component: () => import("/src/components/comptabilite/ComptabiliteTabAnnuel.vue"),
        },
        {
          path: "sapeurs",
          name: "comptabilite-sapeurs",
          meta: { title: "Sapeurs" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.LECTURE),
          component: () => import("/src/components/comptabilite/ComptabiliteTabSapeur.vue"),
        },
        {
          path: "divers",
          name: "comptabilite-divers",
          meta: { title: "Autres" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.LECTURE),
          component: () => import("/src/components/comptabilite/ComptabiliteTabDivers.vue"),
        },
        {
          path: "amendes",
          name: "comptabilite-amendes",
          meta: { title: "Amendes" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.LECTURE),
          component: () => import("/src/components/comptabilite/ComptabiliteTabAmendes.vue"),
        },
      ],
    },
    {
      path: "/publipostage",
      name: "publipostage",
      meta: { title: "Publipostage" },
      component: () => import("/src/pages/PagePublipostage.vue"),
      beforeEnter: permissionGuard(permissions.SAPEUR.LECTURE),
    },
    {
      path: "/statistique",
      name: "statistique",
      meta: { title: "Statistiques" },
      component: () => import("/src/pages/PageStatistique.vue"),
      children: [
        {
          path: "",
          name: "stat-dashboard",
          component: () => import("/src/components/statistique/StatDashboard.vue"),
        },
        {
          path: "sapeur",
          name: "stat-sapeur",
          meta: { title: "Sapeur" },
          component: () => import("/src/components/statistique/StatSapeur.vue"),
        },
        {
          path: "exercice",
          name: "stat-exercice-simple",
          meta: { title: "Exercice" },
          component: () => import("/src/components/statistique/StatExercice.vue"),
        },
        {
          path: "exercice-presence",
          name: "stat-exercice-presence",
          meta: { title: "Présences exercices" },
          component: () => import("/src/components/statistique/StatExercicePresence.vue"),
        },
        {
          path: "intervention",
          name: "stat-intervention",
          meta: { title: "Intervention" },
          component: () => import("/src/components/statistique/StatIntervention.vue"),
        },
        {
          path: "intervention-presence",
          name: "stat-intervention-presence",
          meta: { title: "Présences interventions" },
          component: () => import("/src/components/statistique/StatInterventionPresence.vue"),
        },
        {
          path: "comptabilite",
          name: "stat-comptabilite",
          meta: { title: "Comptabilité" },
          component: () => import("/src/components/statistique/StatComptabilite.vue"),
        },
      ],
    },
    {
      path: "/controles-medicaux",
      name: "controles-medicaux",
      meta: { title: "Contrôles médicaux" },
      beforeEnter: permissionGuard(permissions.CONTROLE_MEDICAL.LECTURE),
      component: () => import("/src/pages/PageControlesMedicaux.vue"),
    },
    {
      path: "/controles-medicaux/:id",
      name: "controle-medical",
      meta: { title: "Contrôle médical" },
      beforeEnter: permissionGuard(permissions.CONTROLE_MEDICAL.LECTURE),
      props: true,
      component: () => import("/src/pages/PageControleMedical.vue"),
    },
    {
      path: "/sms",
      name: "sms",
      meta: { title: "SMS" },
      beforeEnter: permissionGuard(permissions.SMS.LECTURE),
      component: () => import("/src/pages/PageSms.vue"),
    },
    {
      path: "/materiel",
      meta: { title: "Matériel" },
      // Avec la seule permission inventaire, la section se limite à l'onglet Inventaires
      beforeEnter: permissionGuard(permissions.MATERIEL.LECTURE, permissions.MATERIEL.INVENTAIRE),
      component: () => import("/src/pages/PageMateriel.vue"),
      children: [
        {
          path: "tableau-bord",
          name: "materiel-tableau-bord",
          meta: { title: "Tableau de bord" },
          beforeEnter: (to, from) => {
            if (useHasPermission([permissions.MATERIEL.LECTURE]).value) return true;
            if (useHasPermission([permissions.MATERIEL.INVENTAIRE]).value) {
              return { name: "materiel-inventaires" };
            }
            return redirect(to, from);
          },
          component: () => import("/src/components/materiel/TabTableauBord.vue"),
        },
        {
          path: "par-type",
          beforeEnter: permissionGuard(permissions.MATERIEL.LECTURE),
          // Colonnes à scroll indépendant : PageMateriel occupe toute la hauteur.
          meta: { title: "Par type", pleineHauteur: true },
          children: [
            {
              path: "",
              name: "materiel-par-type",
              component: () => import("/src/components/materiel/TabParType.vue"),
            },
            {
              path: ":id",
              name: "materiel-par-type-details",
              props: true,
              component: () => import("/src/components/materiel/TabParType.vue"),
            },
          ],
        },
        {
          path: "par-emplacement",
          beforeEnter: permissionGuard(permissions.MATERIEL.LECTURE),
          // Colonnes à scroll indépendant : PageMateriel occupe toute la hauteur.
          meta: { title: "Par emplacement", pleineHauteur: true },
          children: [
            {
              path: "",
              name: "materiel-par-emplacement",
              component: () => import("/src/components/materiel/TabParEmplacement.vue"),
            },
            {
              path: ":id",
              name: "materiel-par-emplacement-details",
              props: true,
              component: () => import("/src/components/materiel/TabParEmplacement.vue"),
            },
          ],
        },
        {
          path: "par-sapeur",
          beforeEnter: permissionGuard(permissions.MATERIEL.LECTURE),
          // Colonnes à scroll indépendant : PageMateriel occupe toute la hauteur.
          meta: { title: "Par sapeur", pleineHauteur: true },
          children: [
            {
              path: "",
              name: "materiel-par-sapeur",
              component: () => import("/src/components/materiel/TabParSapeur.vue"),
            },
            {
              path: ":id",
              name: "materiel-par-sapeur-details",
              props: true,
              component: () => import("/src/components/materiel/TabParSapeur.vue"),
            },
          ],
        },
        {
          path: "lavages",
          name: "materiel-lavages",
          redirect: { name: "materiel-controles" },
        },
        {
          path: "controles",
          beforeEnter: permissionGuard(permissions.MATERIEL.LECTURE),
          // Colonnes à scroll indépendant : PageMateriel occupe toute la hauteur.
          meta: { title: "Contrôles & maintenances", pleineHauteur: true },
          children: [
            {
              path: "",
              name: "materiel-controles",
              component: () => import("/src/components/materiel/TabControles.vue"),
            },
            {
              path: ":id",
              name: "materiel-controles-details",
              props: true,
              component: () => import("/src/components/materiel/TabControles.vue"),
            },
          ],
        },
        {
          // Emplacement choisi dans « État par emplacement » : filtre l'historique
          path: "inventaires/:emplacementId?",
          name: "materiel-inventaires",
          meta: { title: "Inventaires" },
          props: (route) => ({
            selectionId: route.params.emplacementId ? Number(route.params.emplacementId) : null,
          }),
          beforeEnter: permissionGuard(
            permissions.MATERIEL.LECTURE,
            permissions.MATERIEL.INVENTAIRE,
          ),
          component: () => import("/src/components/materiel/TabInventaires.vue"),
        },
        //   {
        //     path: 'inventaire',
        //     name: 'mat-perso-inventaire',
        //     beforeEnter: permissionGuard(permissions.MATERIEL.LECTURE),
        //     component: () =>
        //       import('/src/components/materiel/MaterielTabInventaire.vue'),
        //   },
      ],
    },
    {
      path: "/inventaires",
      redirect: { name: "materiel-inventaires" },
    },
    {
      // Inventaire : page pleine, sans les onglets du matériel, avec ses propres onglets
      path: "/inventaires/:id",
      meta: { title: "Inventaire" },
      beforeEnter: permissionGuard(permissions.MATERIEL.LECTURE, permissions.MATERIEL.INVENTAIRE),
      props: true,
      component: () => import("/src/pages/PageInventaire.vue"),
      children: [
        { path: "", redirect: { name: "materiel-inventaire-details" } },
        {
          path: "saisie/:noeudId?",
          name: "materiel-inventaire-details",
          props: true,
          component: () => import("/src/components/materiel/OngletSaisieInventaire.vue"),
        },
        {
          path: "ecarts",
          name: "materiel-inventaire-ecarts",
          meta: { title: "Écarts d'inventaire" },
          component: () => import("/src/components/materiel/OngletEcartsInventaire.vue"),
        },
      ],
    },
    {
      path: "/utilisateurs",
      meta: { title: "Utilisateurs" },
      beforeEnter: permissionGuard(permissions.UTILISATEUR.LECTURE),
      props: true,
      component: () => import("/src/pages/PageUtilisateurs.vue"),
      children: [
        {
          path: "",
          name: "utilisateurs",
          component: () => import("/src/components/utilisateur/ListeUtilisateur.vue"),
        },
        {
          path: "manquants",
          name: "utilisateurs-manquants",
          meta: { title: "Sapeurs sans compte" },
          component: () => import("/src/components/utilisateur/SapeurSansCompte.vue"),
        },
      ],
    },
    {
      path: "/configuration",
      name: "parametres",
      meta: { title: "Configuration" },
      beforeEnter: permissionGuard(
        permissions.COMPTABILITE.CONFIG,
        permissions.CONTROLE_MEDICAL.CONFIG,
        permissions.COURS.CONFIG,
        permissions.EXERCICE.CONFIG,
        permissions.FACTURE.CONFIG,
        permissions.FICHE_TRAVAIL.CONFIG,
        permissions.INTERVENTION.CONFIG,
        permissions.MATERIEL.CONFIG,
        permissions.SAPEUR.CONFIG,
        permissions.SIS.CONFIG,
        permissions.SMS.CONFIG,
        permissions.UTILISATEUR.CONFIG,
      ),
      component: () => import("/src/pages/PageConfiguration.vue"),
      children: [
        {
          path: "",
          name: "param-general",
          beforeEnter: permissionGuard(
            permissions.COMPTABILITE.CONFIG,
            permissions.CONTROLE_MEDICAL.CONFIG,
            permissions.COURS.CONFIG,
            permissions.EXERCICE.CONFIG,
            permissions.FACTURE.CONFIG,
            permissions.FICHE_TRAVAIL.CONFIG,
            permissions.INTERVENTION.CONFIG,
            permissions.MATERIEL.CONFIG,
            permissions.SAPEUR.CONFIG,
            permissions.SIS.CONFIG,
            permissions.SMS.CONFIG,
            permissions.UTILISATEUR.CONFIG,
          ),
          component: () => import("/src/components/parametres/ParametreTabGeneral.vue"),
        },
        {
          path: "exercice-comptable",
          name: "param-exercice-comptable",
          meta: { title: "Exercices comptables" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabExerciceComptable.vue"),
        },
        {
          path: "sapeur",
          name: "param-sapeur",
          meta: { title: "Sapeur" },
          beforeEnter: permissionGuard(permissions.SAPEUR.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabSapeur.vue"),
          redirect: { name: "param-sapeur-cours" },
          children: [
            {
              path: "cours",
              name: "param-sapeur-cours",
              meta: { title: "Cours" },
              beforeEnter: permissionGuard(permissions.SAPEUR.CONFIG),
              component: () => import("/src/components/parametres/ParametreCours.vue"),
            },
            {
              path: "fonction",
              name: "param-sapeur-fonction",
              meta: { title: "Fonctions" },
              beforeEnter: permissionGuard(permissions.SAPEUR.CONFIG),
              component: () => import("/src/components/parametres/ParametreFonction.vue"),
            },
            {
              path: "grade",
              name: "param-sapeur-grade",
              meta: { title: "Grades" },
              beforeEnter: permissionGuard(permissions.SAPEUR.CONFIG),
              component: () => import("/src/components/parametres/ParametreGrade.vue"),
            },
          ],
        },
        {
          path: "exercice",
          name: "param-exercice",
          meta: { title: "Exercice" },
          beforeEnter: permissionGuard(permissions.EXERCICE.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabExercice.vue"),
          redirect: { name: "param-exercice-categorie" },
          children: [
            {
              path: "categorie",
              name: "param-exercice-categorie",
              meta: { title: "Catégories" },
              beforeEnter: permissionGuard(permissions.EXERCICE.CONFIG),
              component: () => import("/src/components/parametres/ParametreExerciceCategorie.vue"),
            },
            {
              path: "excuse",
              name: "param-exercice-excuse",
              meta: { title: "Excuses" },
              beforeEnter: permissionGuard(permissions.EXERCICE.CONFIG),
              component: () => import("/src/components/parametres/ParametreExerciceExcuse.vue"),
            },
          ],
        },
        {
          path: "intervention",
          name: "param-intervention",
          meta: { title: "Intervention" },
          beforeEnter: permissionGuard(permissions.INTERVENTION.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabIntervention.vue"),
          redirect: { name: "param-intervention-vehicule" },
          children: [
            {
              path: "vehicule",
              name: "param-intervention-vehicule",
              meta: { title: "Véhicules" },
              beforeEnter: permissionGuard(permissions.INTERVENTION.CONFIG),
              component: () => import("/src/components/parametres/ParametreVehicule.vue"),
            },
            {
              path: "materiel",
              name: "param-intervention-materiel",
              meta: { title: "Matériel" },
              beforeEnter: permissionGuard(permissions.INTERVENTION.CONFIG),
              component: () => import("/src/components/parametres/ParametreMateriel.vue"),
            },
            {
              path: "mission",
              name: "param-intervention-mission",
              meta: { title: "Missions" },
              beforeEnter: permissionGuard(permissions.INTERVENTION.CONFIG),
              component: () => import("/src/components/parametres/ParametreMission.vue"),
            },
            {
              path: "telephone",
              name: "param-intervention-telephone",
              meta: { title: "Téléphones" },
              beforeEnter: permissionGuard(permissions.INTERVENTION.CONFIG),
              component: () => import("/src/components/parametres/ParametreTelephone.vue"),
            },
            {
              path: "traitement",
              name: "param-intervention-traitement",
              meta: { title: "Traitement" },
              beforeEnter: permissionGuard(permissions.INTERVENTION.CONFIG),
              component: () => import("/src/components/parametres/ParametreTraitement.vue"),
            },
            {
              path: "type",
              name: "param-intervention-type",
              meta: { title: "Types d'intervention" },
              beforeEnter: permissionGuard(permissions.INTERVENTION.CONFIG),
              component: () => import("/src/components/parametres/ParametreTypeIntervention.vue"),
            },
            {
              path: "stat",
              name: "param-intervention-stat",
              meta: { title: "Statistique fédérale" },
              beforeEnter: permissionGuard(permissions.INTERVENTION.CONFIG),
              component: () => import("/src/components/parametres/ParametreStatFederal.vue"),
            },
          ],
        },
        {
          path: "fiche-travail",
          name: "param-fiche-travail",
          meta: { title: "Fiche de travail" },
          beforeEnter: permissionGuard(permissions.FICHE_TRAVAIL.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabFicheTravail.vue"),
        },
        {
          path: "sms",
          name: "param-sms",
          meta: { title: "SMS" },
          beforeEnter: permissionGuard(permissions.SMS.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabSms.vue"),
        },
        {
          path: "absence",
          name: "param-absence",
          meta: { title: "Absences" },
          beforeEnter: permissionGuard(permissions.ABSENCE.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabAbsence.vue"),
        },
        {
          path: "comptabilite",
          name: "param-comptabilite",
          meta: { title: "Comptabilité" },
          beforeEnter: permissionGuard(permissions.COMPTABILITE.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabComptabilite.vue"),
          redirect: { name: "param-comptabilite-compte" },
          children: [
            {
              path: "compte",
              name: "param-comptabilite-compte",
              meta: { title: "Comptes" },
              beforeEnter: permissionGuard(permissions.COMPTABILITE.CONFIG),
              component: () => import("/src/components/parametres/ParametreCompte.vue"),
            },
            {
              path: "categorie",
              name: "param-comptabilite-categorie",
              meta: { title: "Catégories comptables" },
              beforeEnter: permissionGuard(permissions.COMPTABILITE.CONFIG),
              component: () => import("/src/components/parametres/ParametreEcritureCategorie.vue"),
            },
            {
              path: "indemnite-exercice",
              name: "param-comptabilite-indemnite-exercice",
              meta: { title: "Imputation exercice & séance" },
              beforeEnter: permissionGuard(permissions.COMPTABILITE.CONFIG),
              component: () => import("/src/components/parametres/ParametreIndemniteExercice.vue"),
            },
            {
              path: "indemnite-intervention",
              name: "param-comptabilite-indemnite-intervention",
              meta: { title: "Imputation intervention" },
              beforeEnter: permissionGuard(permissions.COMPTABILITE.CONFIG),
              component: () =>
                import("/src/components/parametres/ParametreIndemniteIntervention.vue"),
            },
            {
              path: "indemnite-cours",
              name: "param-comptabilite-indemnite-cours",
              meta: { title: "Imputation cours" },
              beforeEnter: permissionGuard(permissions.COMPTABILITE.CONFIG),
              component: () => import("/src/components/parametres/ParametreIndemniteCours.vue"),
            },
            {
              path: "indemnite-frais-annuel",
              name: "param-comptabilite-indemnite-frais-annuel",
              meta: { title: "Frais & indemnités annuels" },
              beforeEnter: permissionGuard(permissions.COMPTABILITE.CONFIG),
              component: () =>
                import("/src/components/parametres/ParametreIndemniteFraisAnnuel.vue"),
            },
            {
              path: "cotisations",
              name: "param-comptabilite-cotisations",
              meta: { title: "Cotisations sociales" },
              beforeEnter: permissionGuard(permissions.COMPTABILITE.CONFIG),
              component: () => import("/src/components/parametres/ParametreAvs.vue"),
            },
            {
              path: "amende",
              name: "param-comptabilite-amende",
              meta: { title: "Amendes" },
              beforeEnter: permissionGuard(permissions.COMPTABILITE.CONFIG),
              component: () => import("/src/components/parametres/ParametreAmende.vue"),
            },
          ],
        },
        {
          path: "facturation",
          name: "param-facturation",
          meta: { title: "Facturation" },
          beforeEnter: permissionGuard(permissions.FACTURE.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabFacturation.vue"),
          redirect: { name: "param-facturation-general" },
          children: [
            {
              path: "general",
              name: "param-facturation-general",
              meta: { title: "Facturation" },
              beforeEnter: permissionGuard(permissions.FACTURE.CONFIG),
              component: () => import("/src/components/parametres/ParametreFacturation.vue"),
            },
            {
              path: "tarifs/:grilleId?",
              name: "param-facturation-tarif",
              meta: { title: "Tarifs" },
              props: (route) => ({
                grilleId: route.params.grilleId ? Number(route.params.grilleId) : null,
              }),
              beforeEnter: permissionGuard(permissions.FACTURE.CONFIG),
              component: () => import("/src/components/parametres/ParametreTarif.vue"),
            },
          ],
        },
        {
          path: "controle-medical",
          name: "param-controle-medical",
          meta: { title: "Contrôles médicaux" },
          beforeEnter: permissionGuard(permissions.CONTROLE_MEDICAL.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabControleMedical.vue"),
          redirect: { name: "param-controle-medical-medecin" },
          children: [
            {
              path: "medecin",
              name: "param-controle-medical-medecin",
              meta: { title: "Médecins" },
              beforeEnter: permissionGuard(permissions.CONTROLE_MEDICAL.CONFIG),
              component: () => import("/src/components/parametres/ParametreMedecin.vue"),
            },
            {
              path: "type",
              name: "param-controle-medical-type",
              meta: { title: "Types de contrôles médicaux" },
              beforeEnter: permissionGuard(permissions.CONTROLE_MEDICAL.CONFIG),
              component: () =>
                import("/src/components/parametres/ParametreControleMedicalType.vue"),
            },
          ],
        },
        {
          path: "materiel",
          name: "param-materiel",
          meta: { title: "Matériel" },
          beforeEnter: permissionGuard(permissions.MATERIEL.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabMateriel.vue"),
          redirect: { name: "param-materiel-categorie" },
          children: [
            {
              path: "categorie",
              name: "param-materiel-categorie",
              meta: { title: "Catégories et types de matériel" },
              beforeEnter: permissionGuard(permissions.MATERIEL.CONFIG),
              component: () =>
                import("/src/components/parametres/ParametreMaterielTypeCategorie.vue"),
            },
            {
              path: "couleur",
              name: "param-materiel-couleur",
              meta: { title: "Couleurs" },
              beforeEnter: permissionGuard(permissions.MATERIEL.CONFIG),
              component: () => import("/src/components/parametres/ParametreMaterielCouleur.vue"),
            },
            {
              path: "emplacement",
              name: "param-materiel-emplacement",
              meta: { title: "Emplacements" },
              beforeEnter: permissionGuard(permissions.MATERIEL.CONFIG),
              component: () =>
                import("/src/components/parametres/ParametreMaterielEmplacement.vue"),
            },
            {
              path: "hangar",
              name: "param-materiel-hangar",
              meta: { title: "Hangars" },
              beforeEnter: permissionGuard(permissions.MATERIEL.CONFIG),
              component: () => import("/src/components/parametres/ParametreMaterielHangar.vue"),
            },
            {
              path: "batterie-type",
              name: "param-materiel-batterie-type",
              meta: { title: "Types de batteries" },
              beforeEnter: permissionGuard(permissions.MATERIEL.CONFIG),
              component: () => import("/src/components/parametres/ParametreBatterieType.vue"),
            },
            {
              path: "tuyau-diametre",
              name: "param-materiel-tuyau-diametre",
              meta: { title: "Diamètres de tuyaux" },
              beforeEnter: permissionGuard(permissions.MATERIEL.CONFIG),
              component: () => import("/src/components/parametres/ParametreTuyauDiametre.vue"),
            },
            {
              path: "controles",
              name: "param-materiel-controles",
              meta: { title: "Contrôles & maintenances" },
              beforeEnter: permissionGuard(permissions.MATERIEL.CONFIG),
              component: () => import("/src/components/parametres/ParametreControles.vue"),
            },
          ],
        },
        {
          path: "roles",
          name: "param-roles",
          meta: { title: "Droits et rôles" },
          beforeEnter: permissionGuard(permissions.UTILISATEUR.CONFIG),
          component: () => import("/src/components/parametres/ParametreTabRole.vue"),
        },
      ],
    },
    {
      path: "/rta",
      name: "rta",
      meta: { title: "RTA" },
      beforeEnter: permissionGuard(permissions.RTA.LECTURE),
      component: () => import("/src/pages/PageRta.vue"),
      redirect: { name: "rta-mutations" },
      children: [
        {
          path: "mutations",
          name: "rta-mutations",
          meta: { title: "Mutations" },
          beforeEnter: permissionGuard(permissions.RTA.LECTURE),
          component: () => import("/src/components/rta/MutationsRta.vue"),
        },
        {
          path: "reference",
          name: "rta-reference",
          meta: { title: "Référence" },
          beforeEnter: permissionGuard(permissions.RTA.LECTURE),
          component: () => import("/src/components/rta/ReferenceRta.vue"),
        },
        {
          path: "gestsis",
          name: "rta-gestsis",
          meta: { title: "GestSIS" },
          beforeEnter: permissionGuard(permissions.RTA.LECTURE),
          component: () => import("/src/components/rta/GestSisRta.vue"),
        },
        {
          path: "fichiers",
          name: "rta-fichiers",
          meta: { title: "Fichiers" },
          beforeEnter: permissionGuard(permissions.RTA.LECTURE),
          component: () => import("/src/components/rta/Fichiers.vue"),
        },
        {
          path: "demandes",
          name: "rta-demandes",
          meta: { title: "Demandes" },
          beforeEnter: permissionGuard(permissions.RTA.LECTURE),
          component: () => import("/src/components/rta/Demandes.vue"),
        },
        {
          path: "agriculteurs",
          name: "rta-agriculteurs",
          meta: { title: "Agriculteurs" },
          beforeEnter: permissionGuard(permissions.RTA.LECTURE),
          component: () => import("/src/components/rta/Agriculteurs.vue"),
        },
      ],
    },
    {
      path: "/about",
      name: "about",
      meta: { title: "À propos" },
      component: () => import("/src/pages/PageAbout.vue"),
    },
    {
      path: "/alarmes",
      name: "alarmes",
      meta: { title: "Alarmes" },
      beforeEnter: adminGuard(),
      component: () => import("/src/pages/PageAlarmes.vue"),
    },
    {
      // Temporaire et sans lien depuis l'application : à ouvrir directement par son URL
      path: "/migration-materiel",
      name: "migration-materiel",
      meta: { title: "Migration du matériel" },
      beforeEnter: [adminOrImpersonatingGuard(), permissionGuard(permissions.INTERVENTION.CONFIG)],
      component: () => import("/src/pages/PageMigrationMateriel.vue"),
    },
    {
      path: "/admin",
      name: "admin",
      meta: { title: "Administration" },
      beforeEnter: adminGuard(),
      component: () => import("/src/pages/PageAdmin.vue"),
      children: [
        {
          path: "organisations",
          name: "admin-organisations",
          meta: { title: "Organisations" },
          beforeEnter: adminGuard(),
          component: () => import("/src/components/admin/AdminOrganisations.vue"),
        },
        {
          path: "organisations/:id",
          name: "admin-organisation-detail",
          meta: { title: "Organisation" },
          props: (route) => ({ id: Number(route.params.id) }),
          beforeEnter: adminGuard(),
          component: () => import("/src/components/admin/AdminOrganisationDetail.vue"),
        },
        {
          path: "users",
          name: "admin-users",
          meta: { title: "Utilisateurs" },
          beforeEnter: adminGuard(),
          component: () => import("/src/components/admin/AdminUsers.vue"),
        },
        {
          path: "users/:id",
          name: "admin-user",
          meta: { title: "Utilisateur" },
          props: (route) => ({ id: Number(route.params.id) }),
          beforeEnter: adminGuard(),
          component: () => import("/src/components/admin/AdminUser.vue"),
        },
        {
          path: "2fa",
          name: "admin-2fa",
          meta: { title: "2FA" },
          beforeEnter: adminGuard(),
          component: () => import("/src/components/admin/AdminTwoFactor.vue"),
        },
        {
          path: "stockage",
          name: "admin-stockage",
          meta: { title: "Stockage" },
          beforeEnter: adminGuard(),
          component: () => import("/src/components/admin/AdminStockage.vue"),
        },
        {
          path: "tokens",
          name: "admin-tokens",
          meta: { title: "Tokens" },
          beforeEnter: adminGuard(),
          component: () => import("/src/components/admin/AdminTokens.vue"),
        },
      ],
    },
    {
      path: "/:pathMatch(.*)*",
      name: "not-found",
      meta: { title: "Page introuvable" },
      component: () => import("/src/pages/PageNotFound.vue"),
    },
  ],
});

// Après un déploiement, les anciens chunks (JS/CSS) disparaissent du serveur : un onglet resté
// ouvert (ou revenant du bfcache) peut, en pleine navigation, tenter de charger un chunk qui
// n'existe plus. Vite déclenche `vite:preloadError` pour tout échec d'import dynamique, quel que
// soit le message d'erreur du navigateur — plus robuste qu'un test sur error.message, et plus
// fiable que `router.onError` (rapporté comme peu fiable dans certains contextes SPA).
//
// vue-router ne met à jour l'URL (le hash) qu'une fois les composants de la route résolus : tant
// que l'import échoue, on reste sur l'ancienne URL. `beforeEach` fournit donc la destination visée
// avant même la tentative de chargement, pour que le rechargement atterrisse là où l'utilisateur
// voulait aller plutôt que de silencieusement recharger la page précédente.
const CHUNK_RELOAD_GUARD_KEY = "chunk-preload-error-reload";
let lastAttemptedPath = null;
let reloadPending = false;

// Rechargement lancé : les erreurs qui suivent (imports résolus à `undefined` après preventDefault,
// d'où « Couldn't resolve component ») en sont des conséquences, à ne pas rapporter.
export const isChunkReloadPending = () => reloadPending;

router.beforeEach((to) => {
  lastAttemptedPath = to.fullPath;
});

window.addEventListener("vite:preloadError", (event) => {
  // Un même import échoue souvent sur plusieurs chunks à la fois (composant parent/enfant,
  // dépendances préchargées) : chacun déclenche l'événement. Une fois le rechargement lancé,
  // on étouffe les suivants, sinon ils remontent comme rejets non gérés avant le déchargement.
  if (reloadPending) {
    event.preventDefault();
    return;
  }

  // sessionStorage indisponible (stockage bloqué) : get renvoie null et on recharge quand même,
  // au prix d'une éventuelle boucle si l'erreur persiste (préférable à rester bloqué sur l'erreur).
  if (safeSessionStorage.get(CHUNK_RELOAD_GUARD_KEY)) {
    // Déjà rechargé sans succès : on laisse Vite relancer l'erreur pour qu'elle soit rapportée.
    return;
  }
  safeSessionStorage.set(CHUNK_RELOAD_GUARD_KEY, "1");
  reloadPending = true;

  // Sans preventDefault, Vite relance l'erreur après l'événement : elle remonterait comme rejet
  // non géré (Sentry) alors que le rechargement la résout.
  event.preventDefault();

  if (lastAttemptedPath) {
    window.location.hash = lastAttemptedPath;
  }
  window.location.reload();
});

router.beforeEach(async (to, from) => {
  NProgress.start();

  const isPublic = to.matched.some((record) => record.meta.public);
  const onlyWhenLoggedOut = to.matched.some((record) => record.meta.onlyWhenLoggedOut);
  const loggedIn = !!TokenService.getAccessToken();

  if (!isPublic && !loggedIn) {
    return {
      name: "login",
      query: { redirect: to.fullPath }, // Store the full path to redirect the user to after login
    };
  }

  // Do not allow user to visit login page or register page if they are logged in
  if (loggedIn && onlyWhenLoggedOut) {
    return {
      name: "accueil",
      query: { redirect: to.fullPath }, // Store the full path to redirect the user to after login
    };
  }
});

router.afterEach(async () => {
  NProgress.done();
  safeSessionStorage.remove(CHUNK_RELOAD_GUARD_KEY);
});

// `localStorage` est partagé entre onglets : si un autre onglet se connecte
// (login normal, ou usurpation/fin d'usurpation admin — même clé `access_token`
// dans les deux cas) pendant qu'on est resté sur /login ou /register, le guard
// `beforeEach` ci-dessus ne se redéclenche pas de lui-même puisqu'aucune
// navigation n'a lieu dans cet onglet. L'événement `storage` (déclenché
// uniquement sur les *autres* onglets que celui qui écrit, jamais l'auteur du
// changement) permet de réagir sans attendre un rechargement manuel.
window.addEventListener("storage", (event) => {
  if (event.key !== "access_token") {
    return;
  }

  if (event.newValue) {
    const onlyWhenLoggedOut = router.currentRoute.value.matched.some(
      (record) => record.meta.onlyWhenLoggedOut,
    );
    if (onlyWhenLoggedOut) {
      router.push({ name: "accueil" }).catch(() => {});
    }
    return;
  }

  // `access_token` supprimé (déconnexion, ou refresh token définitivement
  // révoqué côté serveur) : les autres onglets doivent s'aligner plutôt que
  // de continuer avec un état qui n'existe plus. Le stockage local est déjà
  // nettoyé par l'onglet à l'origine du logout() ; on ne fait ici que purger
  // l'état en mémoire de celui-ci et le renvoyer vers /login.
  const authStore = useAuthStore();
  authStore.logout();
  if (router.currentRoute.value.name !== "login") {
    router.push({ name: "login" }).catch(() => {});
  }
});

export default router;
