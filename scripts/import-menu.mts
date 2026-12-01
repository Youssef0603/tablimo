/**
 * Import a restaurant menu from a text file (see supabase/imports/*.txt for the format).
 *   pnpm menu:import supabase/imports/agha-restaurant-ci.txt            # creates the restaurant (offline, no owner)
 *   pnpm menu:import supabase/imports/agha-restaurant-ci.txt --replace  # restaurant exists: replace its categories and dishes
 * Uses NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local (or the environment).
 * The admin then completes logo, photos, hours, WhatsApp and puts it online from /admin.
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { readFileSync } from "node:fs";

config({ path: ".env.local", quiet: true });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing");
const file = process.argv[2];
if (!file) throw new Error("Usage: pnpm menu:import <file> [--replace]");
const replace = process.argv.includes("--replace");
const db = createClient(url, key, { auth: { persistSession: false } });

type Variant = { fr: string; en: string; price: number };
type Dish = { fr: string; en: string; price: number | null; variants: Variant[]; dfr: string | null; den: string | null };
type Category = { fr: string; en: string; dishes: Dish[] };

const meta: Record<string, string> = {};
const categories: Category[] = [];
const price = (s: string, where: string) => {
  const n = Number(s.replace(/\s/g, ""));
  if (!Number.isInteger(n) || n < 0) throw new Error(`Bad price "${s}" in: ${where}`);
  return n;
};

for (const [i, raw] of readFileSync(file, "utf8").split("\n").entries()) {
  const line = raw.trim();
  if (!line || line.startsWith("# ") || line === "#") continue;
  if (line.startsWith("@")) {
    const [k, ...v] = line.slice(1).split(" ");
    meta[k] = v.join(" ").trim();
  } else if (line.startsWith("#")) {
    const [fr, en] = line.slice(1).split("|").map((s) => s.trim());
    categories.push({ fr, en: en || fr, dishes: [] });
  } else {
    const cat = categories.at(-1);
    if (!cat) throw new Error(`Line ${i + 1}: dish before any category`);
    const [fr, en, p, v, dfr, den] = line.split("|").map((s) => s?.trim() ?? "");
    const variants = v ? v.split("^").map((x) => {
      const [vfr, ven, vp] = x.split("~").map((s) => s.trim());
      return { fr: vfr, en: ven || vfr, price: price(vp, line) };
    }) : [];
    if (!p && !variants.length) throw new Error(`Line ${i + 1}: no price`);
    cat.dishes.push({ fr, en: en || fr, price: p ? price(p, line) : null, variants, dfr: dfr || null, den: den || null });
  }
}
if (!meta.name || !meta.slug) throw new Error("@name and @slug are required");

const check = <T>(r: { data: T; error: { message: string } | null }, what: string): T => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data;
};

console.log(`Database: ${url}`);
const existing = check(await db.from("restaurants").select("id").eq("slug", meta.slug).maybeSingle(), "lookup");
let rid: string;
if (existing) {
  if (!replace) throw new Error(`"${meta.slug}" already exists. Use --replace to replace its menu.`);
  rid = existing.id;
  check(await db.from("categories").delete().eq("restaurant_id", rid), "clear menu");
} else {
  const r = check(await db.from("restaurants").insert({
    name: meta.name, slug: meta.slug, cuisine: meta.cuisine ?? null,
    accent_color: meta.accent ?? undefined, status: "active", published: false,
  }).select("id").single(), "create restaurant");
  rid = r.id;
  check(await db.from("branches").insert({ restaurant_id: rid, name: "Établissement principal", slug: "principal", is_main: true }), "branch");
  check(await db.from("audit_log").insert({ restaurant_id: rid, action: "restaurant.menu_imported", details: { file } }), "audit");
}

let dishCount = 0;
for (const [ci, c] of categories.entries()) {
  const cat = check(await db.from("categories").insert({ restaurant_id: rid, position: ci + 1, name_fr: c.fr, name_en: c.en }).select("id").single(), c.fr);
  const rows = check(await db.from("dishes").insert(c.dishes.map((d, di) => ({
    restaurant_id: rid, category_id: cat.id, position: di + 1, name_fr: d.fr, name_en: d.en,
    description_fr: d.dfr, description_en: d.den, price_fcfa: d.price,
  }))).select("id, position"), `dishes of ${c.fr}`);
  const byPos = new Map(rows.map((r) => [r.position, r.id]));
  const variants = c.dishes.flatMap((d, di) => d.variants.map((v, vi) => ({
    restaurant_id: rid, dish_id: byPos.get(di + 1), position: vi, name_fr: v.fr, name_en: v.en, price_fcfa: v.price,
  })));
  if (variants.length) check(await db.from("dish_variants").insert(variants), `variants of ${c.fr}`);
  dishCount += c.dishes.length;
}
check(await db.from("restaurants").update({ menu_updated_at: new Date().toISOString() }).eq("id", rid), "touch");
console.log(`${existing ? "Replaced" : "Created"} ${meta.name} (/${meta.slug}): ${categories.length} categories, ${dishCount} dishes. Offline until you put it online in /admin.`);
