"use server";
import { z } from "zod";
import { friendlyError, fail, ok, type ActionResult } from "@/server/services/errors";
import { actionContext } from "@/server/services/restaurant-context";

const label = z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{1,24}$/, "Utilisez des lettres, chiffres ou tirets (ex. 12, T4, TERRASSE).");

/** Table QR codes of the main location (branchId null) or of another location. */
export async function createTableCodes(rid: string, labels: string[], zone?: string, branchId: string | null = null): Promise<ActionResult<{ count: number }>> {
  const p = z.array(label).min(1).max(100).safeParse(labels);
  if (!p.success) return fail(p.error.issues[0]!.message);
  if (branchId !== null && !z.uuid().safeParse(branchId).success) return fail("Établissement introuvable.");
  const ctx = await actionContext(rid);
  if (!ctx) return fail("Restaurant introuvable ou accès refusé.");
  const existing = ctx.supabase.from("table_codes").select("label").eq("restaurant_id", rid);
  const { data: have, error: e1 } = await (branchId ? existing.eq("branch_id", branchId) : existing.is("branch_id", null));
  if (e1) return fail(friendlyError(e1));
  const taken = new Set((have ?? []).map((t) => t.label));
  const rows = [...new Set(p.data)].filter((l) => !taken.has(l)).map((l) => ({ restaurant_id: rid, branch_id: branchId, label: l, zone: zone?.trim() || null }));
  if (rows.length) {
    const { error } = await ctx.supabase.from("table_codes").insert(rows);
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
