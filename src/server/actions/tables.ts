"use server";
import { z } from "zod";
import { friendlyError, fail, ok, type ActionResult } from "@/server/services/errors";
import { actionContext } from "@/server/services/restaurant-context";

const label = z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{1,24}$/, "Utilisez des lettres, chiffres ou tirets (ex. 12, T4, TERRASSE).");

export async function createTableCodes(rid: string, labels: string[], zone?: string): Promise<ActionResult<{ count: number }>> {
  const p = z.array(label).min(1).max(100).safeParse(labels);
  if (!p.success) return fail(p.error.issues[0]!.message);
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const rows = [...new Set(p.data)].map((l) => ({ restaurant_id: rid, label: l, zone: zone?.trim() || null }));
  for (const row of rows) {
    const { error } = await ctx.supabase.from("table_codes").upsert(row, { onConflict: "restaurant_id,label", ignoreDuplicates: true });
    if (error) return fail(friendlyError(error));
  }
  return ok({ count: rows.length });
}

export async function deleteTableCode(rid: string, id: string): Promise<ActionResult> {
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const { error } = await ctx.supabase.from("table_codes").delete().eq("id", id).eq("restaurant_id", rid);
  return error ? fail(friendlyError(error)) : ok(undefined);
}
