/**
 * Copy restaurants (menu, hours, branches, logo, cover, dish photos) from your LOCAL database to PRODUCTION.
 *
 *   pnpm copy:prod agha-restaurant-ci                          # copied offline (switch off)
 *   pnpm copy:prod chez-tantie-awa le-cedre cafe-du-plateau --online
 *
 * Asks for the production secret (service_role) key, typed hidden — it is never stored or printed.
 * Local side: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY from .env.local.
 * Production URL: NEXT_PUBLIC_SUPABASE_URL from .env.production.
 * Restaurants are copied without owner accounts (create the owner from /admin afterwards).
 * A restaurant whose link already exists in production is skipped, never overwritten.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { parse } from "dotenv";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";

const slugs = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const online = process.argv.includes("--online");
if (!slugs.length) throw new Error("Usage: pnpm copy:prod <slug> [<slug>…] [--online]");

const local = parse(readFileSync(".env.local"));
const prodUrl = parse(readFileSync(".env.production")).NEXT_PUBLIC_SUPABASE_URL;
if (!local.NEXT_PUBLIC_SUPABASE_URL || !local.SUPABASE_SERVICE_ROLE_KEY || !prodUrl) throw new Error("Missing settings in .env.local / .env.production");
if (prodUrl === local.NEXT_PUBLIC_SUPABASE_URL) throw new Error("Local and production URLs are the same");

let hidden = false;
const output = new Writable({ write(chunk, _e, done) { if (!hidden) process.stdout.write(chunk); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: true });
console.log(`From: ${local.NEXT_PUBLIC_SUPABASE_URL}\nTo:   ${prodUrl}\nRestaurants: ${slugs.join(", ")} (${online ? "online" : "offline"})\n`);
const prodKey = await new Promise<string>((resolve) => {
  rl.question("Production secret key (hidden, paste then Enter): ", (a) => { hidden = false; process.stdout.write("\n"); rl.close(); resolve(a.trim()); });
  hidden = true;
});
if (!prodKey) throw new Error("No key given");

const opts = { auth: { persistSession: false } };
const src = createClient(local.NEXT_PUBLIC_SUPABASE_URL, local.SUPABASE_SERVICE_ROLE_KEY, opts);
const dst = createClient(prodUrl, prodKey, opts);
const BUCKET = "menu-images";

function must<T>(r: { data: T; error: { message: string } | null }, what: string): T {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data;
}

/** Every file under a storage folder (recursive). */
async function listFiles(db: SupabaseClient, prefix: string): Promise<string[]> {
  const out: string[] = [];
  const items = must(await db.storage.from(BUCKET).list(prefix, { limit: 1000 }), `list ${prefix}`) ?? [];
  for (const it of items) {
    const path = `${prefix}/${it.name}`;
    if (it.id) out.push(path); else out.push(...(await listFiles(db, path)));
  }
  return out;
}

for (const slug of slugs) {
  const r = must(await src.from("restaurants").select("*").eq("slug", slug).maybeSingle(), "read restaurant");
  if (!r) { console.log(`✗ ${slug}: not found locally`); continue; }
  const exists = must(await dst.from("restaurants").select("id").eq("slug", slug).maybeSingle(), "check production");
  if (exists) { console.log(`• ${slug}: already in production — skipped`); continue; }

  const rows = async (table: string) => must(await src.from(table).select("*").eq("restaurant_id", r.id), `read ${table}`) as Record<string, unknown>[];
  const [branches, categories, dishes, variants, specials, hours] = await Promise.all(
    ["branches", "categories", "dishes", "dish_variants", "daily_specials", "opening_hours"].map(rows));

  // Photos first, so the menu never points to a missing image.
  const files = await listFiles(src, r.id);
  for (const f of files) {
    const blob = must(await src.storage.from(BUCKET).download(f), `download ${f}`);
    must(await dst.storage.from(BUCKET).upload(f, blob, { contentType: blob.type || "image/webp", cacheControl: "31536000", upsert: true }), `upload ${f}`);
  }

  must(await dst.from("restaurants").insert({ ...r, created_by: null, published: online, status: "active" }), "insert restaurant");
  for (const [table, data] of [["branches", branches], ["categories", categories], ["dishes", dishes], ["dish_variants", variants], ["daily_specials", specials], ["opening_hours", hours]] as const) {
    for (let i = 0; i < data.length; i += 200) must(await dst.from(table).insert(data.slice(i, i + 200)), `insert ${table}`);
  }
  console.log(`✓ ${r.name} (/${slug}): ${categories.length} categories, ${dishes.length} dishes, ${files.length} image files — ${online ? "online" : "offline"}`);
}
console.log("\nDone. Open https://tablimo.com/admin once the site is deployed.");
