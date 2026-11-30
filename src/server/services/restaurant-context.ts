import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { createUserClient } from "@/server/db/clients";
import { requireSession } from "./session";

export type Role = "owner" | "manager" | "editor";
const rank: Record<Role, number> = { owner: 3, manager: 2, editor: 1 };
export const atLeast = (role: Role, min: Role) => rank[role] >= rank[min];

/**
 * The restaurant a dashboard page is about, loaded through RLS (so a foreign id is a 404),
 * plus the current user's role. Platform admins get "owner" powers in support mode.
 */
const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);

/** Restaurant id from what is in the address (its menu link, or an old id link). */
const resolveRestaurantId = cache(async (ref: string): Promise<string> => {
  const key = decodeURIComponent(ref).toLowerCase();
  if (isUuid(key)) return key;
  if (!/^[a-z0-9-]{1,64}$/.test(key)) notFound();
  const { supabase } = await requireSession();
  const { data } = await supabase.from("restaurants").select("id").eq("slug", key).maybeSingle();
  if (!data) notFound();
  return data.id;
});

const contextById = cache(async (rid: string) => {
  const session = await requireSession();
  const { data: restaurant } = await session.supabase
    .from("restaurants")
    .select("*, plan:plans(id, name, limits, features)")
    .eq("id", rid)
    .maybeSingle();
  if (!restaurant) notFound();
  const membership = session.memberships.find((m) => m.restaurant!.id === rid);
  const role: Role = membership?.role ?? "owner";
  /** Dashboard address of this restaurant (readable: its menu link). */
  const dash = `/dashboard/${restaurant.slug}`;
  return { ...session, restaurant, role, dash, supportMode: !membership && session.isPlatformAdmin };
});

/**
 * The restaurant a dashboard page is about, loaded through RLS (so a foreign restaurant is a 404),
 * plus the current user's role. `ref` is the restaurant's menu link (or an old id).
 * Platform admins get "owner" powers in support mode.
 */
export const getRestaurantContext = async (ref: string) => contextById(await resolveRestaurantId(ref));

/** For server actions: user client + slug of the restaurant (RLS-checked). */
export async function actionContext(rid: string) {
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("restaurants").select("id, slug").eq("id", rid).maybeSingle();
  if (!data) return null;
  return { supabase, user, restaurant: data };
}
