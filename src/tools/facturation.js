import { formatNumber, parseDate } from "./formatters.js";
import { toLocalIsoDate } from "./index.js";
import { INTERVENTION_STATUT } from "./intervention.js";
import { TRAVAIL_STATUT } from "./travail.js";

// Unités de `type_unites` utilisées par la facturation
export const UNITE = {
  PIECE: 1,
  HEURE: 2,
  KM: 4,
  FORFAIT: 6,
};

// Sections d'un tarif (GestSIS_API/app/Domaine/Business/Facturation/TarifBusiness.php)
export const TARIF_SECTION = {
  DIVERS: 0,
  PERSONNEL: 1,
  VEHICULE: 2,
  MATERIEL: 3,
  TRAVAIL: 4,
};

// Dans l'ordre d'affichage. Un tarif a au plus un prix par unité.
// - unites : unités facturables, null = toutes
// - prixUnique : un seul prix par tarif
// - avecLibelle : le libellé de chaque prix est imprimé sur la facture
export const tarifSections = [
  {
    id: TARIF_SECTION.PERSONNEL,
    designation: "Personnel",
    unites: [UNITE.HEURE],
    prixUnique: true,
    avecLibelle: false,
  },
  {
    id: TARIF_SECTION.VEHICULE,
    designation: "Véhicules",
    unites: [UNITE.FORFAIT, UNITE.HEURE, UNITE.KM],
    prixUnique: false,
    avecLibelle: true,
  },
  {
    id: TARIF_SECTION.MATERIEL,
    designation: "Matériel",
    unites: [UNITE.PIECE, UNITE.HEURE],
    prixUnique: false,
    avecLibelle: true,
  },
  {
    id: TARIF_SECTION.TRAVAIL,
    designation: "Fiches de travail",
    unites: null,
    prixUnique: true,
    avecLibelle: false,
  },
  {
    id: TARIF_SECTION.DIVERS,
    designation: "Divers",
    unites: null,
    prixUnique: false,
    avecLibelle: true,
  },
];

// Statut d'une ligne de la préparation (colonnes `facturation*`), null = pas sur la facture
export const FACTURATION = {
  FACTURE: 1,
  OFFERT: 2,
};

// Colonnes d'un véhicule ou d'un matériel engagé, par unité facturable de sa section
export const colonnesVehicule = {
  [UNITE.FORFAIT]: { facturation: "facturation_base" },
  [UNITE.HEURE]: { facturation: "facturation_heures", quantite: "heures_engagement" },
  [UNITE.KM]: { facturation: "facturation_km", quantite: "km" },
};
export const colonnesMateriel = {
  [UNITE.PIECE]: { facturation: "facturation_quantite", quantite: "quantite" },
  [UNITE.HEURE]: { facturation: "facturation_heures", quantite: "heures_utilisation" },
};

// Tarifs proposés pour une section ; celui déjà choisi reste proposé s'il a été désactivé
export const tarifsProposes = (grille, section, tarifId) =>
  (grille?.tarifs ?? [])
    .filter((t) => t.section === section && (t.actif || t.id === tarifId))
    .sort((a, b) => a.tri - b.tri);

// « 132.00 / h », ou « 400.00 » pour un forfait
export const prixParUnite = (prix, unite) =>
  unite?.abreviation ? `${formatNumber(prix)} / ${unite.abreviation}` : formatNumber(prix);

// Le prix n'est ajouté que s'il n'y en a qu'un
export const tarifLabel = ({ designation, composantes }, unites) =>
  composantes.length === 1
    ? `${designation} (${prixParUnite(composantes[0].prix, unites[composantes[0].type_unite_id])})`
    : designation;

const somme = (lignes, facturation) =>
  lignes
    .filter((l) => l.facturation === facturation)
    .reduce((total, l) => total + Number(l.total), 0);

export const sommeFacturee = (lignes) => somme(lignes, FACTURATION.FACTURE);
export const sommeOfferte = (lignes) => somme(lignes, FACTURATION.OFFERT);

// Ce qui empêche d'émettre la facture, null si rien (mêmes règles que FactureBusiness::emettre)
export const raisonEmissionBloquee = ({ intervention, preparation, travaux, lignes }) => {
  if (intervention.statut < INTERVENTION_STATUT.VALIDEE) {
    return "Le rapport d'intervention doit d'abord être validé.";
  }
  if (!preparation.debiteur?.trim()) {
    return "Le débiteur doit être renseigné.";
  }
  const coutEffectif =
    !preparation.forfait &&
    ((preparation.facturation_personnel !== null && preparation.tarif_personnel_id === null) ||
      travaux.some(
        (t) => t.statut !== TRAVAIL_STATUT.REFUSE && t.facturation !== null && t.tarif_id === null,
      ));
  if (coutEffectif && intervention.statut < INTERVENTION_STATUT.IMPUTEE) {
    return "L'intervention doit être imputée pour facturer au coût effectif.";
  }
  if (sommeFacturee(lignes) <= 0) {
    return "Le total de la facture doit être supérieur à 0.";
  }
  return null;
};

// Statuts d'une facture (GestSIS_API/app/Domaine/Business/Facturation/FactureBusiness.php)
export const FACTURE_STATUT = {
  ANNULEE: -1,
  EMISE: 0,
  COMPTABILISEE: 1,
  PAYEE: 2,
  PAIEMENT_COMPTABILISE: 3,
};

const factureStatuts = {
  [FACTURE_STATUT.ANNULEE]: { label: "Annulée", badgeClass: "text-bg-secondary" },
  [FACTURE_STATUT.EMISE]: { label: "Émise", badgeClass: "text-bg-info" },
  [FACTURE_STATUT.COMPTABILISEE]: { label: "Comptabilisée", badgeClass: "text-bg-primary" },
  [FACTURE_STATUT.PAYEE]: { label: "Payée", badgeClass: "text-bg-success" },
  [FACTURE_STATUT.PAIEMENT_COMPTABILISE]: {
    label: "Paiement comptabilisé",
    badgeClass: "text-bg-success",
  },
};

// Pour alimenter un <base-select :options="factureStatutOptions">
export const factureStatutOptions = Object.entries(factureStatuts).map(([id, { label }]) => ({
  id: Number(id),
  designation: label,
}));

export function factureStatut(statut) {
  return factureStatuts[statut] ?? { label: "Inconnu", badgeClass: "text-bg-secondary" };
}

// Facture avec ses valeurs calculées : ce qui est dû et jusqu'à quand, rappels compris
export const detailFacture = (facture) => {
  const { statut, rappels } = facture;
  const dernierRappel = rappels.at(-1);
  // Un rappel fixe une nouvelle échéance et peut ajouter des frais
  const echeance = parseDate(dernierRappel?.date ?? facture.date_echeance);
  if (dernierRappel) {
    echeance.setDate(echeance.getDate() + dernierRappel.delai);
  }
  const frais = rappels.reduce((total, r) => total + Number(r.frais), 0);
  const isOuverte = [FACTURE_STATUT.EMISE, FACTURE_STATUT.COMPTABILISEE].includes(statut);
  const jours = Math.round((parseDate(toLocalIsoDate()) - echeance) / 86_400_000);

  return {
    ...facture,
    nomDebiteur: facture.debiteur.split("\n")[0],
    dernierRappel,
    echeance: toLocalIsoDate(echeance),
    frais,
    montantDu: Number(facture.total) + frais,
    isOuverte,
    joursRetard: isOuverte ? Math.max(jours, 0) : 0,
  };
};
