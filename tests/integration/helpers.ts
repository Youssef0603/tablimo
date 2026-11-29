import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/server/db/database.types";

export type Client = SupabaseClient<Database>;

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = () => process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export function service(): Client {
  return createClient<Database>(url(), process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
}

export function anon(): Client {
  return createClient<Database>(url(), anonKey(), { auth: { persistSession: false } });
}

const run = Date.now().toString(36);
let n = 0;
export const uniq = (p: string) => `${p}-${run}-${++n}`;

/** Create a confirmed user and return a client signed in as them. */
export async function userClient(label: string): Promise<{ client: Client; id: string; email: string }> {
  const email = `${uniq(label)}@test.tablimo.dev`;
  const password = "test-password-123";
  const { data, error } = await service().auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const client = createClient<Database>(url(), anonKey(), { auth: { persistSession: false } });
  const { error: e2 } = await client.auth.signInWithPassword({ email, password });
  if (e2) throw e2;
  return { client, id: data.user.id, email };
}

/** A user who signs in with a phone number + password (no SMS). */
export async function phoneUserClient(e164: string): Promise<{ client: Client; id: string }> {
  const email = `p${e164.replace(/\D/g, "")}@phone.tablimo.com`;
  const password = "test-password-123";
  const { data, error } = await service().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { phone: e164 } });
  if (error) throw error;
  const client = createClient<Database>(url(), anonKey(), { auth: { persistSession: false } });
  const { error: e2 } = await client.auth.signInWithPassword({ email, password });
  if (e2) throw e2;
  return { client, id: data.user.id };
}

/** Restaurant created by `owner` through RLS (so the owner trigger runs), published via service role. */
export async function makeRestaurant(owner: Client, name: string, publish = true) {
  const slug = uniq(name.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  const { data: r, error } = await owner.rpc("create_restaurant", { p_name: name, p_slug: slug });
  if (error) throw error;
  if (publish) {
    await owner.from("restaurants").update({ published: true }).eq("id", r.id).throwOnError();
    // Paid-only platform: a published menu is public only with an active subscription.
    await service().from("subscriptions").insert({ restaurant_id: r.id, plan_id: "essentiel", status: "active", paid_until: "2099-01-01", amount_fcfa: 5000, payment_method: "wave" }).throwOnError();
  }
  const { data: c } = await owner.from("categories").insert({ restaurant_id: r.id, name_fr: "Plats" }).select().single().throwOnError();
  const { data: d } = await owner
    .from("dishes")
    .insert({ restaurant_id: r.id, category_id: c!.id, name_fr: "Garba", price_fcfa: 1000 })
    .select()
    .single()
    .throwOnError();
  return { restaurant: r, category: c!, dish: d!, slug };
}
