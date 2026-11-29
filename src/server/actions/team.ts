"use server";
import { z } from "zod";
import { normalizeCIPhone } from "@/lib/format";
import { createUserClient } from "@/server/db/clients";
import { friendlyError, fail, ok, type ActionResult } from "@/server/services/errors";
import { actionContext } from "@/server/services/restaurant-context";

const role = z.enum(["manager", "editor"]);

export async function inviteMember(rid: string, input: { contact: string; role: "manager" | "editor" }): Promise<ActionResult<{ token: string }>> {
  const r = role.safeParse(input.role);
  if (!r.success) return fail("Rôle invalide.");
  const c = input.contact.trim();
  const isEmail = /@/.test(c);
  const email = isEmail ? c.toLowerCase() : null;
  const phone = isEmail ? null : normalizeCIPhone(c);
  if (isEmail && !z.email().safeParse(email).success) return fail("E-mail invalide.");
  if (!isEmail && !phone) return fail("Entrez un e-mail ou un numéro ivoirien à 10 chiffres.");
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const { data, error } = await ctx.supabase.from("invitations")
    .insert({ restaurant_id: rid, email, phone, role: r.data, invited_by: ctx.user.id }).select("token").single();
  return error ? fail(friendlyError(error)) : ok({ token: data.token });
}

export async function revokeInvitation(rid: string, id: string): Promise<ActionResult> {
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const { error } = await ctx.supabase.from("invitations").delete().eq("id", id).eq("restaurant_id", rid);
  return error ? fail(friendlyError(error)) : ok(undefined);
}

export async function changeMemberRole(rid: string, userId: string, newRole: "owner" | "manager" | "editor"): Promise<ActionResult> {
  if (!["owner", "manager", "editor"].includes(newRole)) return fail("Rôle invalide.");
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const { data, error } = await ctx.supabase.from("memberships").update({ role: newRole }).eq("restaurant_id", rid).eq("user_id", userId).select("user_id");
  if (error) return fail(friendlyError(error));
  return data.length ? ok(undefined) : fail("Seul le propriétaire peut modifier les rôles.");
}

export async function removeMember(rid: string, userId: string): Promise<ActionResult> {
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const { data, error } = await ctx.supabase.from("memberships").delete().eq("restaurant_id", rid).eq("user_id", userId).select("user_id");
  if (error) return fail(friendlyError(error));
  return data.length ? ok(undefined) : fail("Seul le propriétaire peut retirer un membre.");
}

export async function acceptInvitation(token: string): Promise<ActionResult<{ restaurantId: string }>> {
  if (!/^[0-9a-f]{48}$/.test(token)) return fail("Cette invitation n'existe pas.");
  const supabase = await createUserClient();
  const { data, error } = await supabase.rpc("accept_invitation", { p_token: token });
  return error ? fail(friendlyError(error)) : ok({ restaurantId: data });
}
