import "server-only";
import type { createUserClient } from "@/server/db/clients";
import { zonedParts } from "@/lib/hours";

type SB = Awaited<ReturnType<typeof createUserClient>>;
const NIL = "00000000-0000-0000-0000-000000000000";

export interface StatsSummary {
  days: { day: string; views: number }[];
  totals: { views: number; whatsapp: number; dishViews: number; shares: number; calls: number; maps: number };
  previousViews: number;
  topDishes: { id: string; name: string; views: number }[];
  tables: { label: string; views: number }[];
}

function isoDaysBack(today: string, n: number): string {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

/** Aggregates daily counters for the last `range` days (plus the previous period for comparison). */
/** branch: undefined = all locations, "" = main location, "cocody" = that location. */
export async function loadStats(supabase: SB, rid: string, range: number, timeZone: string, branch?: string): Promise<StatsSummary> {
  const today = zonedParts(new Date(), timeZone).isoDate;
  const from = isoDaysBack(today, range - 1);
  const prevFrom = isoDaysBack(today, range * 2 - 1);
  const [{ data: rows, error }, { data: dishes }] = await Promise.all([
    (branch === undefined
      ? supabase.from("daily_counters").select("day, metric, dish_id, table_label, count").eq("restaurant_id", rid)
      : supabase.from("daily_counters").select("day, metric, dish_id, table_label, count").eq("restaurant_id", rid).eq("branch_slug", branch)
    ).gte("day", prevFrom).lte("day", today),
    supabase.from("dishes").select("id, name_fr").eq("restaurant_id", rid),
  ]);
  if (error) throw error;
  const names = new Map((dishes ?? []).map((d) => [d.id, d.name_fr]));
  const days = Array.from({ length: range }, (_, i) => ({ day: isoDaysBack(today, range - 1 - i), views: 0 }));
  const byDay = new Map(days.map((d) => [d.day, d]));
  const totals = { views: 0, whatsapp: 0, dishViews: 0, shares: 0, calls: 0, maps: 0 };
  const dishViews = new Map<string, number>();
  const tableViews = new Map<string, number>();
  let previousViews = 0;
  for (const r of rows ?? []) {
    if (r.day < from) { if (r.metric === "menu_view") previousViews += r.count; continue; }
    switch (r.metric) {
      case "menu_view":
        totals.views += r.count;
        byDay.get(r.day)!.views += r.count;
        if (r.table_label) tableViews.set(r.table_label, (tableViews.get(r.table_label) ?? 0) + r.count);
        break;
      case "dish_view":
        totals.dishViews += r.count;
        if (r.dish_id !== NIL && names.has(r.dish_id)) dishViews.set(r.dish_id, (dishViews.get(r.dish_id) ?? 0) + r.count);
        break;
      case "whatsapp_tap": totals.whatsapp += r.count; break;
      case "share": totals.shares += r.count; break;
      case "call_tap": totals.calls += r.count; break;
      case "maps_tap": totals.maps += r.count; break;
    }
  }
  return {
    days, totals, previousViews,
    topDishes: [...dishViews].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, views]) => ({ id, name: names.get(id)!, views })),
    tables: [...tableViews].sort((a, b) => b[1] - a[1]).map(([label, views]) => ({ label, views })),
  };
}
