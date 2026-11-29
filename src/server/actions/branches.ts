"use server";
import { z } from "zod";
import { normalizeCIPhone } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { friendlyError, fail, ok, type ActionResult } from "@/server/services/errors";
import { invalidateMenu } from "@/server/services/public-menu";
import { actionContext } from "@/server/services/restaurant-context";

const input = z.object({ name: z.string().trim().min(1, "Nom requis").max(60), address: z.string().trim().max(200).optional(), phone: z.string().trim().optional() });

export async function saveBranch(rid: string, id: string | null, raw: z.input<typeof input>): Promise<ActionResult> {
  const p = input.safeParse(raw);
  if (!p.success) return fail(p.error.issues[0]!.message);
  const phone = p.data.phone ? normalizeCIPhone(p.data.phone) : null;
  if (p.data.phone && !phone) return fail("Numéro invalide : 10 chiffres, ex. 07 07 12 34 56.");
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const row = { name: p.data.name, address: p.data.address || null, phone };
  const { error } = id
    ? await ctx.supabase.from("branches").update(row).eq("id", id).eq("restaurant_id", rid)
    : await ctx.supabase.from("branches").insert({ ...row, restaurant_id: rid, slug: slugify(p.data.name) || "etablissement" });
  if (error) return fail(friendlyError(error));
  invalidateMenu(ctx.restaurant.slug);
  return ok(undefined);
}

export async function deleteBranch(rid: string, id: string): Promise<ActionResult> {
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const { error } = await ctx.supabase.from("branches").delete().eq("id", id).eq("restaurant_id", rid).eq("is_main", false);
  if (error) return fail(friendlyError(error));
  invalidateMenu(ctx.restaurant.slug);
  return ok(undefined);
}
