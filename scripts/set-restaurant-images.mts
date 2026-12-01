/**
 * Put a logo, a cover and dish photos on an existing restaurant (e.g. after `pnpm menu:import`).
 * Images are stored exactly like the app does it: 400/800/1200 px WebP under {restaurant_id}/{kind}/{id}/.
 *
 *   pnpm images:set <slug> --logo logo.png --cover photo.jpg \
 *     --dish "Hummus=photo.jpg@94,192,540,405" --dish "Batata Harra=other.jpg"
 *
 * A dish photo can be a crop of a bigger picture: "@left,top,width,height" in pixels of the original.
 * Uses NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from .env.local (or the environment).
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

config({ path: ".env.local", quiet: true });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing");
const db = createClient(url, key, { auth: { persistSession: false } });

const [slug, ...args] = process.argv.slice(2);
if (!slug) throw new Error("Usage: pnpm images:set <slug> [--logo file] [--cover file] [--dish \"Name=file[@l,t,w,h]\"]");
const opt = (name: string) => args.flatMap((a, i) => (a === `--${name}` && args[i + 1] ? [args[i + 1]!] : []));

const { data: r, error } = await db.from("restaurants").select("id, name").eq("slug", slug).maybeSingle();
if (error || !r) throw new Error(`Restaurant "${slug}" not found`);
console.log(`Database: ${url}\n${r.name}`);

type Kind = "logo" | "cover" | "dish";
const ASPECT: Record<Kind, number> = { logo: 1, cover: 16 / 9, dish: 4 / 3 };

async function upload(kind: Kind, spec: string): Promise<string> {
  const [file, crop] = spec.split("@") as [string, string | undefined];
  let img = sharp(file).rotate();
  if (crop) {
    const [left, top, width, height] = crop.split(",").map(Number) as [number, number, number, number];
    img = sharp(await img.extract({ left, top, width, height }).toBuffer());
  }
  const source = await img.toBuffer();
  const dir = `${r!.id}/${kind}/${randomUUID()}`;
  for (const w of [400, 800, 1200]) {
    const body = await sharp(source)
      .resize({ width: w, height: Math.round(w / ASPECT[kind]), fit: "cover", position: "attention" })
      .webp({ quality: 74 }).toBuffer();
    const { error: e } = await db.storage.from("menu-images").upload(`${dir}/${w}.webp`, body, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
    if (e) throw new Error(`${kind} upload: ${e.message}`);
  }
  return `${dir}/800.webp`;
}

const patch: Record<string, string> = {};
for (const f of opt("logo")) patch.logo_path = await upload("logo", f);
for (const f of opt("cover")) patch.cover_path = await upload("cover", f);
if (Object.keys(patch).length) {
  const { error: e } = await db.from("restaurants").update({ ...patch, menu_updated_at: new Date().toISOString() }).eq("id", r.id);
  if (e) throw new Error(e.message);
  console.log(`  ${Object.keys(patch).join(", ")} ✓`);
}
for (const d of opt("dish")) {
  const eq = d.indexOf("=");
  const name = d.slice(0, eq), spec = d.slice(eq + 1);
  const { data: dishes } = await db.from("dishes").select("id").eq("restaurant_id", r.id).eq("name_fr", name);
  if (!dishes?.length) { console.warn(`  ! dish not found: ${name}`); continue; }
  const path = await upload("dish", spec);
  await db.from("dishes").update({ image_path: path }).in("id", dishes.map((x) => x.id));
  console.log(`  ${name} ✓`);
}
console.log("Done. The menu updates on the next load (open it from the admin).");
