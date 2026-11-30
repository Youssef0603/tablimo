import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/server/services/admin";

/** The restaurant an admin page is about, loaded once per request. */
export const loadAdminRestaurant = cache(async (id: string) => {
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase } = await requireAdminPage();
  const [{ data: r }, { data: subs }] = await Promise.all([
    supabase.from("restaurants").select("*, plan:plans(id, name, limits, features)").eq("id", id).maybeSingle(),
    supabase.from("subscriptions").select("*").eq("restaurant_id", id).order("created_at", { ascending: false }),
  ]);
  if (!r) notFound();
  // Same rule as the database: paid, with 3 days of grace.
  const graceLimit = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
  const active = (subs ?? []).filter((s) => s.status === "active" && (!s.paid_until || s.paid_until >= graceLimit));
  const paid = active.length > 0;
  const paidUntil = active.map((s) => s.paid_until).filter((d): d is string => Boolean(d)).sort().at(-1) ?? null;
  const live = r.published && paid && r.status === "active";
  return { supabase, r, subs: subs ?? [], paid, paidUntil, live };
});

export const shortDate = (d: string) => new Date(d.length === 10 ? `${d}T00:00:00Z` : d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
