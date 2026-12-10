"use server";
import { z } from "zod";
import { friendlyError, fail, ok, type ActionResult } from "@/server/services/errors";
import { invalidateMenu } from "@/server/services/public-menu";
import { actionContext } from "@/server/services/restaurant-context";
import { DISH_TAGS } from "@/lib/tags";

const uuid = z.uuid();
const price = z.number().int().min(0).max(10_000_000);
const optText = (max: number) => z.string().trim().max(max).transform((s) => (s === "" ? null : s)).nullable().optional();
const NO_ACCESS = "Restaurant introuvable ou accès refusé.";

async function withMenu<T>(rid: string, fn: (ctx: NonNullable<Awaited<ReturnType<typeof actionContext>>>) => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  if (!uuid.safeParse(rid).success) return fail(NO_ACCESS);
  const ctx = await actionContext(rid);
  if (!ctx) return fail(NO_ACCESS);
  const res = await fn(ctx);
  if (res.ok) invalidateMenu(ctx.restaurant.slug);
  return res;
}

// ---------------------------------------------------------------- categories
const categoryInput = z.object({ name_fr: z.string().trim().min(1, "Nom requis").max(60), name_en: optText(60), name_ar: optText(60), visible: z.boolean().optional() });

export async function createCategory(rid: string, input: z.input<typeof categoryInput>): Promise<ActionResult<{ id: string }>> {
  const p = categoryInput.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message);
  return withMenu(rid, async ({ supabase }) => {
    const { count } = await supabase.from("categories").select("*", { count: "exact", head: true }).eq("restaurant_id", rid);
    const { data, error } = await supabase.from("categories").insert({ ...p.data, restaurant_id: rid, position: (count ?? 0) + 1 }).select("id").single();
    return error ? fail(friendlyError(error)) : ok({ id: data.id });
  });
}

export async function updateCategory(rid: string, id: string, input: z.input<typeof categoryInput>): Promise<ActionResult> {
  const p = categoryInput.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message);
  return withMenu(rid, async ({ supabase }) => {
    const { error } = await supabase.from("categories").update(p.data).eq("id", id).eq("restaurant_id", rid);
    return error ? fail(friendlyError(error)) : ok(undefined);
  });
}

export async function deleteCategory(rid: string, id: string): Promise<ActionResult> {
  return withMenu(rid, async ({ supabase }) => {
    const { error } = await supabase.from("categories").delete().eq("id", id).eq("restaurant_id", rid);
    return error ? fail(friendlyError(error)) : ok(undefined);
  });
}

export async function reorderCategories(rid: string, ids: string[]): Promise<ActionResult> {
  if (!z.array(uuid).max(200).safeParse(ids).success) return fail("Ordre invalide.");
  return withMenu(rid, async ({ supabase }) => {
    const { error } = await supabase.rpc("reorder_categories", { p_restaurant: rid, p_ids: ids });
    return error ? fail(friendlyError(error)) : ok(undefined);
  });
}

// ---------------------------------------------------------------- dishes
const variantInput = z.object({ name_fr: z.string().trim().min(1, "Nom de la variante requis").max(40), name_en: optText(40), name_ar: optText(40), price_fcfa: price });
const dishInput = z.object({
  category_id: uuid,
  name_fr: z.string().trim().min(1, "Le nom du plat est requis").max(80),
  name_en: optText(80),
  name_ar: optText(80),
  description_fr: optText(400),
  description_en: optText(400),
  description_ar: optText(400),
  price_fcfa: price.nullable(),
  tags: z.array(z.enum(Object.keys(DISH_TAGS) as [string, ...string[]])).max(7).default([]),
  available: z.boolean().default(true),
  visible: z.boolean().default(true),
  variants: z.array(variantInput).max(12).default([]),
}).refine((d) => d.price_fcfa != null || d.variants.length > 0, { message: "Indiquez un prix (ou des variantes avec prix)." });

export type DishInput = z.input<typeof dishInput>;

export async function saveDish(rid: string, id: string | null, input: DishInput): Promise<ActionResult<{ id: string; slug: string }>> {
  const p = dishInput.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message);
  const { variants, ...fields } = p.data;
  return withMenu(rid, async ({ supabase }) => {
    let dishId = id;
    if (dishId) {
      const { error } = await supabase.from("dishes").update(fields).eq("id", dishId).eq("restaurant_id", rid);
      if (error) return fail(friendlyError(error));
    } else {
      const { count } = await supabase.from("dishes").select("*", { count: "exact", head: true }).eq("category_id", fields.category_id);
      const { data, error } = await supabase.from("dishes").insert({ ...fields, restaurant_id: rid, position: (count ?? 0) + 1 }).select("id").single();
      if (error) return fail(friendlyError(error));
      dishId = data.id;
    }
    const { error: ve } = await supabase.rpc("set_dish_variants", { p_dish: dishId, p_variants: variants });
    if (ve) return fail(friendlyError(ve));
    const { data: saved } = await supabase.from("dishes").select("slug").eq("id", dishId).single();
    return ok({ id: dishId, slug: saved?.slug ?? dishId });
  });
}

/** Quick action: change the price of a dish, or of one of its variants. */
export async function setPrice(rid: string, target: { dishId: string } | { variantId: string }, value: number): Promise<ActionResult> {
  if (!price.safeParse(value).success) return fail("Prix invalide.");
  return withMenu(rid, async ({ supabase }) => {
    const q = "dishId" in target
      ? supabase.from("dishes").update({ price_fcfa: value }).eq("id", target.dishId).eq("restaurant_id", rid).select("id")
      : supabase.from("dish_variants").update({ price_fcfa: value }).eq("id", target.variantId).eq("restaurant_id", rid).select("id");
    const { data, error } = await q;
    if (error) return fail(friendlyError(error));
    return data.length ? ok(undefined) : fail(NO_ACCESS);
  });
}

/** Quick action: sold out / available again. */
export async function setAvailability(rid: string, dishId: string, available: boolean): Promise<ActionResult> {
  return withMenu(rid, async ({ supabase }) => {
    const { data, error } = await supabase.from("dishes").update({ available }).eq("id", dishId).eq("restaurant_id", rid).select("id");
    if (error) return fail(friendlyError(error));
    return data.length ? ok(undefined) : fail(NO_ACCESS);
  });
}

/** Image already uploaded to storage by the browser (see lib/image-process). */
export async function setDishImage(rid: string, dishId: string, path: string | null): Promise<ActionResult> {
  if (path !== null && !path.startsWith(`${rid}/`)) return fail("Chemin d'image invalide.");
  return withMenu(rid, async ({ supabase }) => {
    const { data: before } = await supabase.from("dishes").select("image_path").eq("id", dishId).eq("restaurant_id", rid).maybeSingle();
    const { error } = await supabase.from("dishes").update({ image_path: path }).eq("id", dishId).eq("restaurant_id", rid);
    if (error) return fail(friendlyError(error));
    if (before?.image_path && before.image_path !== path) await removeImageSet(supabase, before.image_path);
    return ok(undefined);
  });
}

export async function duplicateDish(rid: string, dishId: string): Promise<ActionResult<{ id: string; slug: string }>> {
  return withMenu(rid, async ({ supabase }) => {
    const { data, error } = await supabase.rpc("duplicate_dish", { p_dish: dishId });
    if (error) return fail(friendlyError(error));
    const { data: copy } = await supabase.from("dishes").select("slug").eq("id", data as string).single();
    return ok({ id: data as string, slug: copy?.slug ?? (data as string) });
  });
}

export async function deleteDish(rid: string, dishId: string): Promise<ActionResult> {
  return withMenu(rid, async ({ supabase }) => {
    const { data, error } = await supabase.from("dishes").delete().eq("id", dishId).eq("restaurant_id", rid).select("image_path");
    if (error) return fail(friendlyError(error));
    if (data[0]?.image_path) await removeImageSet(supabase, data[0].image_path);
    return ok(undefined);
  });
}

export async function reorderDishes(rid: string, categoryId: string, ids: string[]): Promise<ActionResult> {
  if (!z.array(uuid).max(500).safeParse(ids).success) return fail("Ordre invalide.");
  return withMenu(rid, async ({ supabase }) => {
    const { error } = await supabase.rpc("reorder_dishes", { p_category: categoryId, p_ids: ids });
    return error ? fail(friendlyError(error)) : ok(undefined);
  });
}

// ---------------------------------------------------------------- menu of the day
const specialInput = z.object({
  valid_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dish_id: uuid.nullable().optional(),
  title_fr: z.string().trim().min(1, "Titre requis").max(80),
  title_en: optText(80),
  title_ar: optText(80),
  description_fr: optText(200),
  description_en: optText(200),
  description_ar: optText(200),
  price_fcfa: price.nullable().optional(),
  /** null = all locations. */
  branch_id: uuid.nullable().optional(),
  image_path: z.string().max(300).regex(/^[0-9a-f-]{36}\/dish\/[0-9a-f-]{36}\/\d+\.(webp|jpg)$/).nullable().optional(),
}).refine((s) => s.dish_id || s.price_fcfa != null, { message: "Indiquez le prix de la formule.", path: ["price_fcfa"] });

export async function addSpecial(rid: string, input: z.input<typeof specialInput>): Promise<ActionResult<{ id: string }>> {
  const p = specialInput.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message);
  if (p.data.image_path && !p.data.image_path.startsWith(`${rid}/`)) return fail(NO_ACCESS);
  return withMenu(rid, async ({ supabase }) => {
    const { data, error } = await supabase.from("daily_specials").insert({ ...p.data, restaurant_id: rid }).select("id").single();
    return error ? fail(friendlyError(error)) : ok({ id: data.id });
  });
}

export async function deleteSpecial(rid: string, id: string): Promise<ActionResult> {
  return withMenu(rid, async ({ supabase }) => {
    const { error } = await supabase.from("daily_specials").delete().eq("id", id).eq("restaurant_id", rid);
    return error ? fail(friendlyError(error)) : ok(undefined);
  });
}

/** Repeat specials from one day on another (e.g. "same as yesterday"), for one location (and those for all locations). */
export async function copySpecials(rid: string, from: string, to: string, branchId: string | null = null): Promise<ActionResult<{ count: number }>> {
  if (branchId !== null && !uuid.safeParse(branchId).success) return fail(NO_ACCESS);
  return withMenu(rid, async ({ supabase }) => {
    const cols = "dish_id, branch_id, title_fr, title_en, title_ar, description_fr, description_en, description_ar, price_fcfa, image_path, position";
    const q = (day: string) => {
      const base = supabase.from("daily_specials").select(cols).eq("restaurant_id", rid).eq("valid_on", day);
      return branchId ? base.or(`branch_id.is.null,branch_id.eq.${branchId}`) : base;
    };
    const [{ data: src, error }, { data: already }] = await Promise.all([q(from), q(to)]);
    if (error) return fail(friendlyError(error));
    // Never twice the same dish of the day (e.g. one for all locations copied from two locations).
    const seen = new Set((already ?? []).map((s) => `${s.branch_id}|${s.title_fr}`));
    const rows = (src ?? []).filter((s) => !seen.has(`${s.branch_id}|${s.title_fr}`));
    if (!rows.length) return ok({ count: 0 });
    const { error: e2 } = await supabase.from("daily_specials").insert(rows.map((s) => ({ ...s, restaurant_id: rid, valid_on: to })));
    return e2 ? fail(friendlyError(e2)) : ok({ count: rows.length });
  });
}

// ---------------------------------------------------------------- helpers
type SB = NonNullable<Awaited<ReturnType<typeof actionContext>>>["supabase"];
async function removeImageSet(supabase: SB, path: string) {
  const dir = path.replace(/\/[^/]+$/, "");
  const ext = path.endsWith(".jpg") ? "jpg" : "webp";
  await supabase.storage.from("menu-images").remove([400, 800, 1200].map((w) => `${dir}/${w}.${ext}`));
}
