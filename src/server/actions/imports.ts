"use server";
import { friendlyError, fail, ok, type ActionResult } from "@/server/services/errors";
import { actionContext } from "@/server/services/restaurant-context";

/** Record an uploaded paper menu. Designed so an AI extraction job can later fill `extracted`. */
export async function registerMenuImport(rid: string, path: string): Promise<ActionResult> {
  if (!path.startsWith(`${rid}/`)) return fail("Fichier invalide.");
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const { error } = await ctx.supabase.from("menu_imports").insert({ restaurant_id: rid, file_path: path, created_by: ctx.user.id });
  return error ? fail(friendlyError(error)) : ok(undefined);
}
