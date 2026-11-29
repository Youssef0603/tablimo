export interface PlanInfo { id: string; name: string; price: number; limits: Record<string, number>; features: Record<string, boolean> }

/** Human-readable plan features (French), derived from the plan's limits/flags (data, not code). */
export function planFeatures(p: PlanInfo): string[] {
  const l = p.limits, f = p.features;
  return [
    `${l.max_dishes ?? "∞"} plats avec photos`,
    `Statistiques sur ${l.stats_history_days && l.stats_history_days >= 365 ? "1 an" : `${l.stats_history_days ?? 30} jours`}`,
    l.max_members && l.max_members > 1 ? `Équipe : ${l.max_members} personnes` : "",
    l.max_branches && l.max_branches > 1 ? `${l.max_branches} établissements` : "",
    f.table_qr ? "QR code par table + stats par table" : "QR code à imprimer",
    f.menu_import_help ? "Nous saisissons votre menu papier" : "",
    "Commandes WhatsApp, menu du jour, FR/EN",
  ].filter(Boolean);
}
