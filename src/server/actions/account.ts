"use server";
import { z } from "zod";
import { createUserClient } from "@/server/db/clients";
import { friendlyError, fail, ok, type ActionResult } from "@/server/services/errors";

export async function updateMyName(name: string): Promise<ActionResult> {
  const p = z.string().trim().min(2, "Nom trop court").max(80).safeParse(name);
  if (!p.success) return fail(p.error.issues[0]!.message);
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Session expirée. Reconnectez-vous.");
  const { error } = await supabase.from("profiles").update({ full_name: p.data }).eq("id", user.id);
  return error ? fail(friendlyError(error)) : ok(undefined);
}
