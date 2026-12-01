"use server";
import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { phoneAuthEmail } from "@/lib/auth-identity";
import { normalizeCIPhone } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { createServiceClient, createUserClient } from "@/server/db/clients";
import { friendlyError, fail, ok, type ActionResult } from "@/server/services/errors";
import { invalidateMenu } from "@/server/services/public-menu";

async function requireAdmin() {
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("platform_admins").select("user_id").eq("user_id", user.id).maybeSingle();
  return data ? { supabase, user } : null;
}
const FORBIDDEN = "Réservé aux administrateurs.";

type Contact = { email?: string | null; phone?: string | null; fullName?: string | null };
const contact = z.object({
  email: z.email("E-mail invalide").or(z.literal("")).nullable().optional(),
  phone: z.string().nullable().optional(),
  fullName: z.string().trim().max(80).nullable().optional(),
});

/** Readable temporary password to give to the owner (they can change it in "Mon compte"). */
function tempPassword(): string {
  const words = ["attieke", "garba", "alloco", "bissap", "kedjenou", "placali", "foutou", "choukouya"];
  const w = words[crypto.getRandomValues(new Uint32Array(1))[0]! % words.length]!;
  return `${w}-${String(crypto.getRandomValues(new Uint32Array(1))[0]! % 10000).padStart(4, "0")}`;
}

/**
 * Find an owner by Ivorian phone number, or create one with a temporary password
 * (no SMS needed: the admin hands the password over). Owners sign in with their phone only.
 * Service role, admin only.
 */
async function findOrCreateUser({ phone, fullName }: Contact): Promise<{ id: string; password?: string } | { error: string }> {
  const svc = createServiceClient();
  const e164 = phone ? normalizeCIPhone(phone) : null;
  if (phone && !e164) return { error: "Numéro invalide : 10 chiffres, ex. 07 07 12 34 56." };
  if (!e164) return { error: "Indiquez le téléphone du propriétaire." };
  const { data: found } = await svc.from("profiles").select("id").eq("phone", e164).maybeSingle();
  if (found) return { id: found.id };
  const password = tempPassword();
  const { data, error } = await svc.auth.admin.createUser({
    email: phoneAuthEmail(e164),
    password,
    email_confirm: true,
    user_metadata: { phone: e164, ...(fullName ? { full_name: fullName } : {}) },
  });
  if (error || !data.user) return { error: "Impossible de créer le compte du propriétaire." };
  return { id: data.user.id, password };
}

/** Admin: is this menu link free? */
export async function adminCheckSlug(slug: string): Promise<{ slug: string; available: boolean }> {
  const s = slugify(slug);
  const a = await requireAdmin();
  if (!a || !s) return { slug: s, available: false };
  const { data } = await a.supabase.rpc("is_slug_available", { p_slug: s });
  return { slug: s, available: Boolean(data) };
}

/** Admin: set a new temporary password for a user (forgotten password, via WhatsApp support). */
export async function resetUserPassword(rid: string, userId: string): Promise<ActionResult<{ password: string }>> {
  const a = await requireAdmin();
  if (!a) return fail(FORBIDDEN);
  const password = tempPassword();
  const { error } = await createServiceClient().auth.admin.updateUserById(userId, { password });
  if (error) return fail("Impossible de réinitialiser le mot de passe.");
  await a.supabase.rpc("log_admin_action", { p_restaurant: rid, p_action: "user.password_reset", p_details: { user_id: userId } });
  return ok({ password });
}

async function slugOf(supabase: Awaited<ReturnType<typeof createUserClient>>, rid: string) {
  const { data } = await supabase.from("restaurants").select("slug").eq("id", rid).maybeSingle();
  return data?.slug ?? null;
}

export async function adminCreateRestaurant(input: { name: string; slug?: string; whatsapp?: string } & Contact): Promise<ActionResult<{ id: string; slug: string; password?: string }>> {
  const a = await requireAdmin();
  if (!a) return fail(FORBIDDEN);
  const p = z.object({ name: z.string().trim().min(2, "Nom requis").max(80), slug: z.string().optional(), whatsapp: z.string().optional() }).and(contact).safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message);
  const wa = p.data.whatsapp ? normalizeCIPhone(p.data.whatsapp) : null;
  if (p.data.whatsapp && !wa) return fail("Numéro WhatsApp invalide.");
  const { data: r, error } = await a.supabase.rpc("create_restaurant", { p_name: p.data.name, p_slug: slugify(p.data.slug || p.data.name) });
  if (error) return fail(friendlyError(error));
  if (wa) await a.supabase.from("restaurants").update({ whatsapp: wa, phone: wa }).eq("id", r.id);
  await a.supabase.from("branches").insert({ restaurant_id: r.id, name: "Établissement principal", slug: "principal", is_main: true });
  await a.supabase.from("categories").insert([
    { restaurant_id: r.id, name_fr: "Plats", name_en: "Mains", position: 1 },
    { restaurant_id: r.id, name_fr: "Boissons", name_en: "Drinks", position: 2 },
  ]);
  if (p.data.email || p.data.phone) {
    const u = await findOrCreateUser(p.data);
    if ("error" in u) return fail(`Restaurant créé, mais : ${u.error}`);
    const { error: me } = await a.supabase.from("memberships").insert({ restaurant_id: r.id, user_id: u.id, role: "owner" });
    if (me) return fail(friendlyError(me));
    await a.supabase.rpc("log_admin_action", { p_restaurant: r.id, p_action: "restaurant.owner_assigned", p_details: { user_id: u.id } });
    return ok({ id: r.id, slug: r.slug, password: u.password });
  }
  return ok({ id: r.id, slug: r.slug });
}

export async function transferOwnership(rid: string, input: Contact): Promise<ActionResult<{ password?: string }>> {
  const a = await requireAdmin();
  if (!a) return fail(FORBIDDEN);
  const p = contact.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message);
  const u = await findOrCreateUser(p.data);
  if ("error" in u) return fail(u.error);
  const { error } = await a.supabase.from("memberships").upsert({ restaurant_id: rid, user_id: u.id, role: "owner" }, { onConflict: "restaurant_id,user_id" });
  if (error) return fail(friendlyError(error));
  // One owner per restaurant: whoever had access before loses it.
  const { error: e2 } = await a.supabase.from("memberships").delete().eq("restaurant_id", rid).neq("user_id", u.id);
  if (e2) return fail(friendlyError(e2));
  await a.supabase.rpc("log_admin_action", { p_restaurant: rid, p_action: "restaurant.ownership_transferred", p_details: { to: u.id } });
  return ok({ password: u.password });
}

export async function recordPayment(rid: string, input: { plan_id: string; amount_fcfa: number; payment_method: string; payment_reference?: string; months: number; notes?: string }): Promise<ActionResult> {
  const a = await requireAdmin();
  if (!a) return fail(FORBIDDEN);
  const p = z.object({
    plan_id: z.string().min(1),
    amount_fcfa: z.number().int().min(0),
    payment_method: z.enum(["wave", "orange_money", "mtn_momo", "moov_money", "cash", "bank", "other"]),
    payment_reference: z.string().trim().max(80).optional(),
    months: z.number().int().min(1).max(24),
    notes: z.string().trim().max(300).optional(),
  }).safeParse(input);
  if (!p.success) return fail("Paiement invalide.");
  // Extend from the current expiry if still active, otherwise from today.
  const { data: last } = await a.supabase.from("subscriptions").select("paid_until").eq("restaurant_id", rid).eq("status", "active").order("paid_until", { ascending: false }).limit(1).maybeSingle();
  const today = new Date().toISOString().slice(0, 10);
  const start = last?.paid_until && last.paid_until >= today ? last.paid_until : today;
  const until = new Date(`${start}T00:00:00Z`);
  until.setUTCMonth(until.getUTCMonth() + p.data.months);
  const paid_until = until.toISOString().slice(0, 10);
  const { error } = await a.supabase.from("subscriptions").insert({
    restaurant_id: rid, plan_id: p.data.plan_id, amount_fcfa: p.data.amount_fcfa, payment_method: p.data.payment_method,
    payment_reference: p.data.payment_reference || null, notes: p.data.notes || null,
    status: "active", starts_at: today, paid_until, recorded_by: a.user.id,
  });
  if (error) return fail(friendlyError(error));
  const { error: e2 } = await a.supabase.from("restaurants").update({ plan_id: p.data.plan_id }).eq("id", rid);
  if (e2) return fail(friendlyError(e2));
  await a.supabase.rpc("log_admin_action", { p_restaurant: rid, p_action: "subscription.payment_recorded", p_details: { ...p.data, paid_until } });
  const slug = await slugOf(a.supabase, rid);
  if (slug) invalidateMenu(slug);
  return ok(undefined);
}

export async function setRestaurantPlan(rid: string, planId: string): Promise<ActionResult> {
  const a = await requireAdmin();
  if (!a) return fail(FORBIDDEN);
  const { error } = await a.supabase.from("restaurants").update({ plan_id: planId }).eq("id", rid);
  if (error) return fail(friendlyError(error));
  await a.supabase.rpc("log_admin_action", { p_restaurant: rid, p_action: "restaurant.plan_changed", p_details: { plan_id: planId } });
  const slug = await slugOf(a.supabase, rid);
  if (slug) invalidateMenu(slug);
  return ok(undefined);
}

export async function setRestaurantStatus(rid: string, status: "active" | "suspended"): Promise<ActionResult> {
  const a = await requireAdmin();
  if (!a) return fail(FORBIDDEN);
  const { error } = await a.supabase.from("restaurants").update({ status }).eq("id", rid);
  if (error) return fail(friendlyError(error));
  await a.supabase.rpc("log_admin_action", { p_restaurant: rid, p_action: status === "suspended" ? "restaurant.suspended" : "restaurant.reactivated" });
  const slug = await slugOf(a.supabase, rid);
  if (slug) invalidateMenu(slug, { slugListChanged: true });
  return ok(undefined);
}

export async function setRestaurantPublished(rid: string, published: boolean): Promise<ActionResult> {
  const a = await requireAdmin();
  if (!a) return fail(FORBIDDEN);
  const { error } = await a.supabase.from("restaurants").update({ published: Boolean(published) }).eq("id", rid);
  if (error) return fail(friendlyError(error));
  await a.supabase.rpc("log_admin_action", { p_restaurant: rid, p_action: published ? "restaurant.published" : "restaurant.unpublished" });
  const slug = await slugOf(a.supabase, rid);
  if (slug) invalidateMenu(slug, { slugListChanged: true });
  return ok(undefined);
}

/** Dashboard screens the admin can jump to from a restaurant's page. */
const SUPPORT_TARGETS: Record<string, string> = {
  home: "", menu: "/menu", colors: "/reglages/apparence", info: "/reglages/infos",
  hours: "/reglages/horaires", specials: "/menu-du-jour", qr: "/qr",
};

/** Open a restaurant's dashboard in support mode. Always audited. */
export async function startSupportSession(rid: string, target = "home"): Promise<void> {
  const a = await requireAdmin();
  if (!a) redirect("/");
  await a.supabase.rpc("log_admin_action", { p_restaurant: rid, p_action: "support.impersonate" });
  const slug = await slugOf(a.supabase, rid);
  redirect(`/dashboard/${slug ?? rid}${SUPPORT_TARGETS[target] ?? ""}`);
}

const planSchema = z.object({
  id: z.string().regex(/^[a-z0-9_-]{2,32}$/, "Identifiant : lettres minuscules, chiffres, tirets"),
  name: z.string().trim().min(1).max(40),
  price_fcfa_monthly: z.number().int().min(0),
  price_fcfa_yearly: z.number().int().min(1).nullable().optional(),
  active: z.boolean(),
  sort: z.number().int(),
  limits: z.record(z.string(), z.number().int().min(0)),
  features: z.record(z.string(), z.boolean()),
});

/** Update an existing plan, or create a new one (`create`: insert only, never overwrites a plan). */
export async function savePlan(input: z.input<typeof planSchema>, opts: { create?: boolean } = {}): Promise<ActionResult> {
  const a = await requireAdmin();
  if (!a) return fail(FORBIDDEN);
  const p = planSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message);
  if (p.data.price_fcfa_monthly <= 0) return fail("Le prix doit être supérieur à 0.");
  const { error } = opts.create
    ? await a.supabase.from("plans").insert(p.data)
    : await a.supabase.from("plans").update(p.data).eq("id", p.data.id);
  if (error) return fail(friendlyError(error));
  await a.supabase.rpc("log_admin_action", { p_restaurant: null as unknown as string, p_action: "plan.saved", p_details: p.data });
  revalidateTag("plans");
  // Plan options show on the public menus (e.g. the "Menu créé avec Tablimo" footer): refresh them all now.
  const { data: onPlan } = await a.supabase.from("restaurants").select("slug").eq("plan_id", p.data.id);
  for (const r of onPlan ?? []) invalidateMenu(r.slug, { warm: false });
  return ok(undefined);
}
