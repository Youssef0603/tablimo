"use server";
import { z } from "zod";
import { normalizeCIPhone } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { createUserClient } from "@/server/db/clients";
import { friendlyError, fail, ok, type ActionResult } from "@/server/services/errors";
import { invalidateMenu } from "@/server/services/public-menu";
import { actionContext } from "@/server/services/restaurant-context";

const phone = z.string().trim().transform((s, ctx) => {
  if (s === "") return null;
  const n = normalizeCIPhone(s);
  if (!n) { ctx.addIssue({ code: "custom", message: "Numéro invalide : 10 chiffres, ex. 07 07 12 34 56." }); return z.NEVER; }
  return n;
}).nullable().optional();
const optText = (max: number) => z.string().trim().max(max).transform((s) => (s === "" ? null : s)).nullable().optional();

export async function createRestaurant(input: { name: string; slug?: string; whatsapp?: string }): Promise<ActionResult<{ id: string }>> {
  const p = z.object({
    name: z.string().trim().min(2, "Nom du restaurant requis").max(80),
    slug: z.string().trim().optional(),
    whatsapp: phone,
  }).safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message);
  const supabase = await createUserClient();
  const slug = slugify(p.data.slug || p.data.name);
  const { data, error } = await supabase.rpc("create_restaurant", { p_name: p.data.name, p_slug: slug });
  if (error) return fail(friendlyError(error));
  if (p.data.whatsapp) await supabase.from("restaurants").update({ whatsapp: p.data.whatsapp, phone: p.data.whatsapp }).eq("id", data.id);
  await supabase.from("branches").insert({ restaurant_id: data.id, name: "Établissement principal", slug: "principal", is_main: true });
  // Starter categories so the editor isn't empty.
  await supabase.from("categories").insert([
    { restaurant_id: data.id, name_fr: "Plats", name_en: "Mains", position: 1 },
    { restaurant_id: data.id, name_fr: "Boissons", name_en: "Drinks", position: 2 },
  ]);
  return ok({ id: data.id });
}

export async function checkSlug(slug: string): Promise<{ available: boolean; slug: string }> {
  const s = slugify(slug);
  const supabase = await createUserClient();
  const { data } = await supabase.rpc("is_slug_available", { p_slug: s });
  return { available: Boolean(data), slug: s };
}

const settingsInput = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  tagline_fr: optText(120),
  tagline_en: optText(120),
  tagline_ar: optText(120),
  cuisine: optText(60),
  address: optText(200),
  maps_url: z.string().trim().url("Lien Google Maps invalide").or(z.literal("")).transform((s) => s || null).nullable().optional(),
  phone,
  whatsapp: phone,
  accent_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  logo_path: z.string().nullable().optional(),
  cover_path: z.string().nullable().optional(),
  published: z.boolean().optional(),
  default_locale: z.enum(["fr", "en", "ar"]).optional(),
  menu_theme: z.enum(["light", "dark"]).optional(),
});

export async function updateRestaurant(rid: string, input: z.input<typeof settingsInput>): Promise<ActionResult> {
  const p = settingsInput.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]!.message);
  for (const k of ["logo_path", "cover_path"] as const) {
    const v = p.data[k];
    if (v && !v.startsWith(`${rid}/`)) return fail("Chemin d'image invalide.");
  }
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const { data, error } = await ctx.supabase.from("restaurants").update(p.data).eq("id", rid).select("id");
  if (error) return fail(friendlyError(error));
  if (!data.length) return fail("Seuls le propriétaire et les gérants peuvent modifier ces informations.");
  invalidateMenu(ctx.restaurant.slug, { slugListChanged: p.data.published !== undefined });
  return ok(undefined);
}

export async function changeSlug(rid: string, newSlug: string): Promise<ActionResult<{ slug: string }>> {
  const slug = slugify(newSlug);
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const { data, error } = await ctx.supabase.from("restaurants").update({ slug }).eq("id", rid).select("slug");
  if (error) return fail(friendlyError(error));
  if (!data.length) return fail("Seuls le propriétaire et les gérants peuvent modifier le lien.");
  invalidateMenu(ctx.restaurant.slug, { slugListChanged: true });
  invalidateMenu(slug);
  return ok({ slug });
}

const slot = z.object({ weekday: z.number().int().min(0).max(6), opens_at: z.string().regex(/^\d{2}:\d{2}$/), closes_at: z.string().regex(/^\d{2}:\d{2}$/) });

export async function setOpeningHours(rid: string, slots: z.input<typeof slot>[]): Promise<ActionResult> {
  const p = z.array(slot).max(28).safeParse(slots);
  if (!p.success) return fail("Horaires invalides.");
  if (p.data.some((s) => s.opens_at === s.closes_at)) return fail("L'heure d'ouverture et de fermeture ne peuvent pas être identiques.");
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const { error } = await ctx.supabase.rpc("set_opening_hours", { p_restaurant: rid, p_slots: p.data });
  if (error) return fail(friendlyError(error));
  invalidateMenu(ctx.restaurant.slug);
  return ok(undefined);
}
