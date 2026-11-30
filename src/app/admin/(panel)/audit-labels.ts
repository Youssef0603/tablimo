const LABELS: Record<string, string> = {
  "restaurant.create_on_behalf": "Restaurant créé",
  "restaurant.owner_assigned": "Propriétaire ajouté",
  "restaurant.ownership_transferred": "Propriétaire changé",
  "restaurant.plan_changed": "Formule changée",
  "restaurant.published": "Menu mis en ligne",
  "restaurant.unpublished": "Menu retiré",
  "restaurant.suspended": "Restaurant suspendu",
  "restaurant.reactivated": "Restaurant réactivé",
  "subscription.payment_recorded": "Paiement enregistré",
  "support.impersonate": "Vue propriétaire ouverte",
  "support.page_view": "Page consultée en vue propriétaire",
  "user.password_reset": "Nouveau mot de passe créé",
  "plan.saved": "Formule modifiée",
};
/** Readable French label for an audit-log action code. */
export const auditLabel = (action: string) => LABELS[action] ?? action;
