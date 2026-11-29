/**
 * Demo photos for the 3 seeded restaurants.
 *
 *   pnpm photos:prepare <dir-with-raw-jpgs> <manifest.json>   # once: optimise + store in supabase/seed-photos (committed)
 *   pnpm db:photos                                             # after `pnpm db:reset`: upload + attach to dishes
 *
 * Images are uploaded exactly like the app does it: 400/800/1200 px WebP under {restaurant_id}/{kind}/{id}/.
 */
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

config({ path: ".env.local", quiet: true });
const DIR = "supabase/seed-photos";
const WIDTHS = [400, 800, 1200] as const;

const R = { maquis: "b0000000-0000-4000-8000-000000000001", lebanese: "b0000000-0000-4000-8000-000000000002", cafe: "b0000000-0000-4000-8000-000000000003" };

// photo key -> [restaurant, dish name_fr]
const DISHES: Record<string, [keyof typeof R, string]> = {
  "poulet-braise": ["maquis", "Poulet braisé"], "poisson-braise": ["maquis", "Poisson thon braisé"], "carpe-braisee": ["maquis", "Carpe braisée"],
  choukouya: ["maquis", "Choukouya de mouton"], brochettes: ["maquis", "Brochettes de bœuf"], garba: ["maquis", "Garba"],
  kedjenou: ["maquis", "Kedjenou de poulet"], "attieke-poisson": ["maquis", "Attiéké poisson braisé"], "sauce-graine": ["maquis", "Sauce graine & riz"],
  foutou: ["maquis", "Foutou banane sauce claire"], placali: ["maquis", "Placali sauce kplala"], "alloco-poulet": ["maquis", "Alloco poulet"],
  alloco: ["maquis", "Alloco"], attieke: ["maquis", "Attiéké"], "riz-blanc": ["maquis", "Riz blanc"], "frites-igname": ["maquis", "Frites d'igname"],
  bissap: ["maquis", "Bissap maison"], gnamakoudji: ["maquis", "Gnamakoudji"], biere: ["maquis", "Flag"], coca: ["maquis", "Coca-Cola"], eau: ["maquis", "Eau minérale"],
  houmous: ["lebanese", "Houmous"], moutabal: ["lebanese", "Moutabal"], taboule: ["lebanese", "Taboulé"], fattouche: ["lebanese", "Fattouche"],
  falafel: ["lebanese", "Falafels"], kebbe: ["lebanese", "Kebbé"], rakakat: ["lebanese", "Rakakat"], "chawarma-poulet": ["lebanese", "Chawarma poulet"],
  "chawarma-boeuf": ["lebanese", "Chawarma bœuf"], "chich-taouk": ["lebanese", "Chich taouk"], kafta: ["lebanese", "Kafta"],
  "grillade-mixte": ["lebanese", "Grillade mixte"], baklava: ["lebanese", "Baklawa"], mouhallabie: ["lebanese", "Mouhallabié"],
  citronnade: ["lebanese", "Citronnade à la menthe"], ayran: ["lebanese", "Ayran"], "cocktail-fruits": ["lebanese", "Cocktail de fruits frais"],
  expresso: ["cafe", "Expresso"], cappuccino: ["cafe", "Cappuccino"], "cafe-touba": ["cafe", "Café Touba"], "the-menthe": ["cafe", "Thé à la menthe"],
  "chocolat-chaud": ["cafe", "Chocolat chaud"], "formule-petit-dej": ["cafe", "Formule petit-déj"], croissant: ["cafe", "Croissant"],
  "pain-au-chocolat": ["cafe", "Pain au chocolat"], omelette: ["cafe", "Omelette complète"], "jus-gingembre": ["cafe", "Jus de gingembre"],
  "jus-ananas": ["cafe", "Jus d'ananas"], "smoothie-mangue": ["cafe", "Smoothie mangue-passion"], "cake-banane": ["cafe", "Cake banane"], "tarte-coco": ["cafe", "Tarte coco"],
};
const COVERS: Record<string, keyof typeof R> = { "cover-maquis": "maquis", "cover-lebanese": "lebanese", "cover-cafe": "cafe" };
const LOGOS: Record<keyof typeof R, { text: string; bg: string; fg: string }> = {
  maquis: { text: "TA", bg: "#D35400", fg: "#FFF4E6" },
  lebanese: { text: "LC", bg: "#0F3D2E", fg: "#E8D9A8" },
  cafe: { text: "CP", bg: "#2B1D14", fg: "#F3E6D3" },
};

async function prepare(rawDir: string, manifestPath: string) {
  mkdirSync(DIR, { recursive: true });
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { key: string; file: string; page_url: string; author: string; license: string }[];
  const credits: string[] = ["# Demo photo credits", "", "Used only for local/staging demo data. Unsplash License, or Wikimedia Commons (CC0 / CC BY-SA 4.0, credit required) as listed per photo.", ""];
  for (const m of manifest) {
    const src = m.file.startsWith("/") ? m.file : join(rawDir, m.file);
    if (!existsSync(src)) continue;
    const isCover = m.key.startsWith("cover-");
    await sharp(src).rotate().resize({ width: isCover ? 1600 : 1200, height: isCover ? 900 : 900, fit: "cover", position: "attention" })
      .webp({ quality: 72 }).toFile(join(DIR, `${m.key}.webp`));
    credits.push(`- \`${m.key}\` — ${m.author} — ${m.license} — ${m.page_url}`);
  }
  writeFileSync(join(DIR, "CREDITS.md"), credits.join("\n") + "\n");
  console.log(`prepared ${manifest.length} photos into ${DIR}`);
}

async function upload() {
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const files = new Set(readdirSync(DIR).filter((f) => f.endsWith(".webp")).map((f) => f.replace(/\.webp$/, "")));

  async function put(rid: string, kind: string, input: Buffer, aspect: number): Promise<string> {
    const dir = `${rid}/${kind}/${randomUUID()}`;
    for (const w of WIDTHS) {
      const body = await sharp(input).resize({ width: w, height: Math.round(w / aspect), fit: "cover", position: "attention" }).webp({ quality: w === 400 ? 60 : w === 800 ? 66 : 70, effort: 6 }).toBuffer();
      const { error } = await sb.storage.from("menu-images").upload(`${dir}/${w}.webp`, body, { contentType: "image/webp", cacheControl: "31536000", upsert: true });
      if (error) throw error;
    }
    return `${dir}/800.webp`;
  }

  let n = 0;
  for (const [key, [rest, name]] of Object.entries(DISHES)) {
    if (!files.has(key)) continue;
    const path = await put(R[rest], "dish", readFileSync(join(DIR, `${key}.webp`)), 4 / 3);
    const { error } = await sb.from("dishes").update({ image_path: path }).eq("restaurant_id", R[rest]).eq("name_fr", name);
    if (error) throw error;
    n++;
  }
  for (const [key, rest] of Object.entries(COVERS)) {
    if (!files.has(key)) continue;
    const path = await put(R[rest], "cover", readFileSync(join(DIR, `${key}.webp`)), 16 / 9);
    await sb.from("restaurants").update({ cover_path: path }).eq("id", R[rest]).throwOnError();
    n++;
  }
  for (const [rest, l] of Object.entries(LOGOS) as [keyof typeof R, (typeof LOGOS)[keyof typeof R]][]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${l.bg}"/><circle cx="256" cy="256" r="196" fill="none" stroke="${l.fg}" stroke-opacity=".35" stroke-width="6"/><text x="256" y="300" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="150" font-weight="700" fill="${l.fg}" letter-spacing="6">${l.text}</text></svg>`;
    const path = await put(R[rest], "logo", await sharp(Buffer.from(svg)).png().toBuffer(), 1);
    await sb.from("restaurants").update({ logo_path: path }).eq("id", R[rest]).throwOnError();
  }
  // Specials: show the linked dish photo (already via dish_id) — nothing to do.
  // Public menus are cached: purge them.
  for (const slug of ["chez-tantie-awa", "le-cedre", "cafe-du-plateau"]) {
    await fetch(`${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/api/revalidate`, {
      method: "POST", headers: { "x-revalidate-secret": process.env.REVALIDATE_SECRET ?? "" }, body: JSON.stringify({ slug }),
    }).catch(() => undefined);
  }
  console.log(`uploaded ${n} photos + 3 logos`);
}

const [cmd, a, b] = process.argv.slice(2);
if (cmd === "prepare") await prepare(a!, b!);
else await upload();
