"use server";
import { z } from "zod";
import { normalizeCIPhone } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { friendlyError, fail, ok, type ActionResult } from "@/server/services/errors";
import { invalidateMenu } from "@/server/services/public-menu";
import { actionContext } from "@/server/services/restaurant-context";

const NO_ACCESS = "Restaurant introuvable ou accès refusé.";
const BAD_PHONE = "Numéro invalide : 10 chiffres, ex. 07 07 12 34 56.";
const uuid = z.uuid();

const input = z.object({
  name: z.string().trim().min(1, "Nom requis").max(60),
  address: z.string().trim().max(200).optional(),
  phone: z.string().trim().optional(),
  whatsapp: z.string().trim().optional(),
  maps_url: z.string().trim().max(500).optional(),
});

export async function saveBranch(rid: string, id: string | null, raw: z.input<typeof input>): Promise<ActionResult<{ slug: string }>> {
  const p = input.safeParse(raw);
  if (!p.success) return fail(p.error.issues[0]!.message);
  const phone = p.data.phone ? normalizeCIPhone(p.data.phone) : null;
  if (p.data.phone && !phone) return fail(BAD_PHONE);
  const whatsapp = p.data.whatsapp ? normalizeCIPhone(p.data.whatsapp) : null;
  if (p.data.whatsapp && !whatsapp) return fail(BAD_PHONE);
  const maps = p.data.maps_url || null;
  if (maps && !/^https:\/\/([a-z0-9-]+\.)*(google\.[a-z.]+|goo\.gl|maps\.app\.goo\.gl)\//i.test(maps)) return fail("Collez un lien Google Maps (https://maps.app.goo.gl/…).");
  if (!uuid.safeParse(rid).success) return fail(NO_ACCESS);
  const ctx = await actionContext(rid);
  if (!ctx) return fail(NO_ACCESS);
  const row = { name: p.data.name, address: p.data.address || null, phone, whatsapp, maps_url: maps };
  if (id) {
    const { data, error } = await ctx.supabase.from("branches").update(row).eq("id", id).eq("restaurant_id", rid).select("slug").single();
    if (error) return fail(friendlyError(error));
    invalidateMenu(ctx.restaurant.slug);
    return ok({ slug: data.slug });
  }
  // Readable, unique link per location: ?b=cocody, ?b=cocody-2…
  const { data: taken } = await ctx.supabase.from("branches").select("slug").eq("restaurant_id", rid);
  const used = new Set((taken ?? []).map((b) => b.slug.toLowerCase()));
  const base = slugify(p.data.name).slice(0, 40) || "etablissement";
  let slug = base;
  for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
  const { error } = await ctx.supabase.from("branches").insert({ ...row, restaurant_id: rid, slug, position: used.size });
  if (error) return fail(friendlyError(error));
  invalidateMenu(ctx.restaurant.slug);
  return ok({ slug });
}

export async function deleteBranch(rid: string, id: string): Promise<ActionResult> {
  const ctx = await actionContext(rid);
  if (!ctx) return fail(NO_ACCESS);
  const { error } = await ctx.supabase.from("branches").delete().eq("id", id).eq("restaurant_id", rid).eq("is_main", false);
  if (error) return fail(friendlyError(error));
  invalidateMenu(ctx.restaurant.slug);
  return ok(undefined);
}

const change = z.object({
  hidden: z.boolean(),
  available: z.boolean().nullable(),
  price_fcfa: z.number().int().min(0).max(10_000_000).nullable(),
});

/** A dish at one location: hidden, sold out, or another price. All defaults = remove the change. */
export async function setBranchDish(rid: string, branchId: string, dishId: string, raw: z.input<typeof change>): Promise<ActionResult> {
  const p = change.safeParse(raw);
  if (!p.success || !uuid.safeParse(branchId).success || !uuid.safeParse(dishId).success) return fail("Modification invalide.");
  const ctx = await actionContext(rid);
  if (!ctx) return fail(NO_ACCESS);
  const { data: b } = await ctx.supabase.from("branches").select("id").eq("id", branchId).eq("restaurant_id", rid).maybeSingle();
  if (!b) return fail(NO_ACCESS);
  const plain = !p.data.hidden && p.data.available == null && p.data.price_fcfa == null;
  const { error } = plain
    ? await ctx.supabase.from("branch_dish_overrides").delete().eq("branch_id", branchId).eq("dish_id", dishId).eq("restaurant_id", rid)
    : await ctx.supabase.from("branch_dish_overrides").upsert({ branch_id: branchId, dish_id: dishId, restaurant_id: rid, ...p.data }, { onConflict: "branch_id,dish_id" });
  if (error) return fail(friendlyError(error));
  invalidateMenu(ctx.restaurant.slug);
  return ok(undefined);
}

/** A new dish offered at one location only: hidden at every other location (including the main one). */
export async function limitDishToBranch(rid: string, dishId: string, branchId: string): Promise<ActionResult> {
  if (!uuid.safeParse(dishId).success || !uuid.safeParse(branchId).success) return fail("Modification invalide.");
  const ctx = await actionContext(rid);
  if (!ctx) return fail(NO_ACCESS);
  const { data: others, error } = await ctx.supabase.from("branches").select("id").eq("restaurant_id", rid).neq("id", branchId);
  if (error) return fail(friendlyError(error));
  if (others.length) {
    const { error: e2 } = await ctx.supabase.from("branch_dish_overrides").upsert(
      others.map((b) => ({ branch_id: b.id, dish_id: dishId, restaurant_id: rid, hidden: true, available: null, price_fcfa: null })),
      { onConflict: "branch_id,dish_id" });
    if (e2) return fail(friendlyError(e2));
  }
  invalidateMenu(ctx.restaurant.slug);
  return ok(undefined);
}
