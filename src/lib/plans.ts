import settings from "@/i18n/dict/settings";

export interface PlanInfo { id: string; name: string; price: number; yearly?: number | null; limits: Record<string, number>; features: Record<string, boolean> }

/** Price of a paid period: 12 months use the yearly price when the plan has one. */
export function periodPrice(p: { price: number; yearly?: number | null }, months: number): number {
  return months === 12 && p.yearly ? p.yearly : p.price * months;
}
/** Months offered by the yearly price (e.g. 100 000 vs 12 × 10 000 → 2). 0 when there is no yearly offer. */
export function freeMonths(p: { price: number; yearly?: number | null }): number {
  if (!p.yearly || p.price <= 0) return 0;
  return Math.max(0, Math.round((p.price * 12 - p.yearly) / p.price));
}

export type PlanFeatureText = typeof settings.fr.plan.features;

/** Human-readable plan features, derived from the plan's limits/flags (data, not code). French by default. */
export function planFeatures(p: PlanInfo, s: PlanFeatureText = settings.fr.plan.features): string[] {
  const l = p.limits, f = p.features;
  return [
    s.dishes(l.max_dishes ?? null),
    s.stats(l.stats_history_days ?? 30),
    l.max_branches && l.max_branches > 1 ? s.branches(l.max_branches) : "",
    f.table_qr ? s.tableQr : s.printQr,
    f.menu_import_help ? s.importHelp : "",
    s.base,
  ].filter(Boolean);
}
