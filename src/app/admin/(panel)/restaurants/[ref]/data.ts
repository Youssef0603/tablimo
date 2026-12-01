import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/server/services/admin";

/** The restaurant an admin page is about, loaded once per request. */
export const loadAdminRestaurant = cache(async (ref: string) => {
  // `ref` is the restaurant's menu link (readable URLs) or, for old links, its id.
  const key = decodeURIComponent(ref).toLowerCase();
  if (!/^[a-z0-9-]{1,64}$/.test(key)) notFound();
  const byId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(key);
  const { supabase } = await requireAdminPage();
  const { data: r } = await supabase.from("restaurants").select("*, plan:plans(id, name, limits, features)").eq(byId ? "id" : "slug", key).maybeSingle();
  if (!r) notFound();
  const id = r.id;
  const { data: subs } = await supabase.from("subscriptions").select("*").eq("restaurant_id", id).order("created_at", { ascending: false });
  // Same rule as the database: paid, with 3 days of grace.
  const graceLimit = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
  const active = (subs ?? []).filter((s) => s.status === "active" && (!s.paid_until || s.paid_until >= graceLimit));
  const paid = active.length > 0;
  const paidUntil = active.map((s) => s.paid_until).filter((d): d is string => Boolean(d)).sort().at(-1) ?? null;
  // Online = switch on and not suspended (payment is tracked but does not hide the menu).
  const live = r.published && r.status === "active";
  return { supabase, r, subs: subs ?? [], paid, paidUntil, live };
});

export const shortDate = (d: string, intl = "fr-FR") => new Date(d.length === 10 ? `${d}T00:00:00Z` : d).toLocaleDateString(intl, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
