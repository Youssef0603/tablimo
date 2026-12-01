/** Generate landing-page images from the real demo menus (run with the app on :3000 and the demo data loaded). */
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
// Hide the Next.js dev-tools button when run against `pnpm dev`.
const shot = async () => { await page.addStyleTag({ content: "nextjs-portal{display:none!important}" }); return page.screenshot(); };
for (const [lang, file] of [["fr", "menu-preview.webp"], ["ar", "menu-preview-ar.webp"]] as const) {
  await page.goto(`${base}/chez-tantie-awa?lang=${lang}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await sharp(await shot()).webp({ quality: 78 }).toFile(`public/landing/${file}`);
}
// The three demo menus, as customers see them, for the landing's "Examples" phones.
mkdirSync("public/landing/menus", { recursive: true });
for (const slug of ["chez-tantie-awa", "le-cedre", "cafe-du-plateau"]) {
  for (const lang of ["fr", "en", "ar"] as const) {
    await page.goto(`${base}/${slug}?lang=${lang}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    await sharp(await shot()).webp({ quality: 74 }).toFile(`public/landing/menus/${slug}-${lang}.webp`);
  }
}
await browser.close();

// Only Unsplash-licensed photos here (no credit required) — see supabase/seed-photos/CREDITS.md.
mkdirSync("public/landing/dishes", { recursive: true });
await sharp("supabase/seed-photos/cover-maquis.webp").webp({ quality: 68 }).toFile("public/landing/hero.webp");
for (const [slug, key] of [["chez-tantie-awa", "cover-maquis"], ["le-cedre", "cover-lebanese"], ["cafe-du-plateau", "cover-cafe"]]) {
  await sharp(`supabase/seed-photos/${key}.webp`).resize(900, 900, { fit: "cover", position: "attention" }).webp({ quality: 68 }).toFile(`public/landing/${slug}.webp`);
}
for (const key of ["poulet-braise", "houmous", "cappuccino", "poisson-braise", "falafel", "grillade-mixte", "croissant", "chawarma-poulet", "smoothie-mangue", "baklava"]) {
  await sharp(`supabase/seed-photos/${key}.webp`).resize(520, 640, { fit: "cover", position: "attention" }).webp({ quality: 66 }).toFile(`public/landing/dishes/${key}.webp`);
}
console.log("landing images written to public/landing");
