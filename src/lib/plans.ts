import settings from "@/i18n/dict/settings";

export interface PlanInfo { id: string; name: string; price: number; limits: Record<string, number>; features: Record<string, boolean> }

export type PlanFeatureText = typeof settings.fr.plan.features;

/** Human-readable plan features, derived from the plan's limits/flags (data, not code). French by default. */
export function planFeatures(p: PlanInfo, s: PlanFeatureText = settings.fr.plan.features): string[] {
  const l = p.limits, f = p.features;
  return [
    s.dishes(l.max_dishes ?? null),
    s.stats(l.stats_history_days ?? 30),
    l.max_members && l.max_members > 1 ? s.team(l.max_members) : "",
    l.max_branches && l.max_branches > 1 ? s.branches(l.max_branches) : "",
    f.table_qr ? s.tableQr : s.printQr,
    f.menu_import_help ? s.importHelp : "",
    s.base,
  ].filter(Boolean);
}
