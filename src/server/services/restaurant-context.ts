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
export const getRestaurantContext = cache(async (rid: string) => {
  if (!/^[0-9a-f-]{36}$/.test(rid)) notFound();
  const session = await requireSession();
  const { data: restaurant } = await session.supabase
    .from("restaurants")
    .select("*, plan:plans(id, name, limits, features)")
    .eq("id", rid)
    .maybeSingle();
  if (!restaurant) notFound();
  const membership = session.memberships.find((m) => m.restaurant!.id === rid);
  const role: Role = membership?.role ?? "owner";
  return { ...session, restaurant, role, supportMode: !membership && session.isPlatformAdmin };
});

/** For server actions: user client + slug of the restaurant (RLS-checked). */
export async function actionContext(rid: string) {
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("restaurants").select("id, slug").eq("id", rid).maybeSingle();
  if (!data) return null;
  return { supabase, user, restaurant: data };
}
