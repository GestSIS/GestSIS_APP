// Statuts d'une intervention (GestSIS_API/app/Domaine/Business/InterventionBusiness.php
// INTERVENTION_STATUT_*), centralisés ici pour un affichage cohérent (libellé +
// couleur de badge) partout dans l'app plutôt que dupliqués par écran.
// Valeurs des statuts, pour les comparaisons dans le code
export const INTERVENTION_STATUT = {
  A_SAISIR: 0,
  A_VALIDER: 1,
  VALIDEE: 2,
  IMPUTEE: 3,
};
// Décision de facturer (interventions.statut_facturation)
export const INTERVENTION_FACTURATION_STATUT = {
  A_CHOISIR: 0,
  A_FACTURER: 1,
  NON_FACTURE: 2,
  FACTUREE: 3,
};

export const interventionStatuts = {
  [INTERVENTION_STATUT.A_SAISIR]: { label: "A saisir", badgeClass: "text-bg-secondary" },
  [INTERVENTION_STATUT.A_VALIDER]: { label: "A valider", badgeClass: "text-bg-warning" },
  [INTERVENTION_STATUT.VALIDEE]: { label: "Validée", badgeClass: "text-bg-primary" },
  [INTERVENTION_STATUT.IMPUTEE]: { label: "Imputée", badgeClass: "text-bg-success" },
};

const interventionFacturationStatuts = {
  [INTERVENTION_FACTURATION_STATUT.A_CHOISIR]: {
    label: "A choisir",
    badgeClass: "text-bg-warning",
  },
  [INTERVENTION_FACTURATION_STATUT.A_FACTURER]: { label: "A facturer", badgeClass: "text-bg-info" },
  [INTERVENTION_FACTURATION_STATUT.NON_FACTURE]: {
    label: "Non facturée",
    badgeClass: "text-bg-secondary",
  },
  [INTERVENTION_FACTURATION_STATUT.FACTUREE]: { label: "Facturée", badgeClass: "text-bg-success" },
};

// Statuts que l'on peut choisir ; « Facturée » vient de l'émission de la facture
export const interventionFacturationChoix = [
  INTERVENTION_FACTURATION_STATUT.A_CHOISIR,
  INTERVENTION_FACTURATION_STATUT.A_FACTURER,
  INTERVENTION_FACTURATION_STATUT.NON_FACTURE,
].map((id) => ({ id, designation: interventionFacturationStatuts[id].label }));

export function interventionStatut(statut) {
  return interventionStatuts[statut] ?? { label: "Inconnu", badgeClass: "text-bg-secondary" };
}

export function interventionFacturationStatut(statut) {
  return (
    interventionFacturationStatuts[statut] ?? {
      label: "Inconnu",
      badgeClass: "text-bg-secondary",
    }
  );
}
