/** Generate landing-page images from the real demo menus (run with the app on :3000 and the demo data loaded). */
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
for (const [lang, file] of [["fr", "menu-preview.webp"], ["ar", "menu-preview-ar.webp"]] as const) {
  await page.goto(`${base}/chez-tantie-awa?lang=${lang}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await sharp(await page.screenshot()).webp({ quality: 78 }).toFile(`public/landing/${file}`);
}
await browser.close();

for (const [slug, key] of [["chez-tantie-awa", "cover-maquis"], ["le-cedre", "cover-lebanese"], ["cafe-du-plateau", "cover-cafe"]]) {
  await sharp(`supabase/seed-photos/${key}.webp`).resize(800, 500, { fit: "cover", position: "attention" }).webp({ quality: 70 }).toFile(`public/landing/${slug}.webp`);
}
console.log("landing images written to public/landing");
