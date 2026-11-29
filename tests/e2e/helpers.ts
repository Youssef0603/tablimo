import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { deflateSync } from "node:zlib";
import type { Page } from "@playwright/test";

config({ path: ".env.local", quiet: true });

export const DEMO_PASSWORD = "tablimo-demo";

/** What the team does in /admin after a Wave payment (shortcut for tests). Also purges the menu cache. */
export async function recordPayment(restaurantId: string, plan = "essentiel") {
  const svc = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const { error } = await svc.from("subscriptions").insert({ restaurant_id: restaurantId, plan_id: plan, status: "active", paid_until: "2099-01-01", amount_fcfa: 5000, payment_method: "wave" });
  if (error) throw error;
  const { data } = await svc.from("restaurants").select("slug").eq("id", restaurantId).single();
  await fetch("http://localhost:3100/api/revalidate", { method: "POST", headers: { "x-revalidate-secret": process.env.REVALIDATE_SECRET ?? "" }, body: JSON.stringify({ slug: data!.slug }) });
}

async function openLogin(page: Page, next: string) {
  await page.goto(`/connexion?next=${encodeURIComponent(next)}`);
  await page.locator("form[data-ready]").waitFor();
}

export async function loginWithEmail(page: Page, email: string, next = "/dashboard", password = DEMO_PASSWORD) {
  await openLogin(page, next);
  await page.getByRole("tab", { name: "E-mail" }).click();
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/connexion"));
}

export async function loginWithPhone(page: Page, phone: string, next = "/dashboard", password = DEMO_PASSWORD) {
  await openLogin(page, next);
  await page.getByLabel("Numéro de téléphone").fill(phone);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/connexion"));
}

/** A fresh, unused Ivorian mobile number for sign-up tests. */
export const freshPhone = () => `05${String(Date.now()).slice(-8)}`;

export async function signUpWithPhone(page: Page, phone: string, name = "Test Owner", password = "motdepasse-123") {
  await page.goto("/connexion?mode=inscription");
  await page.locator("form[data-ready]").waitFor();
  await page.getByLabel("Votre nom").fill(name);
  await page.getByLabel("Numéro de téléphone").fill(phone);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/connexion"));
}

/** Generate a valid PNG (solid colour) for upload tests. */
function makePng(w: number, h: number, [r, g, b]: [number, number, number]): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const byte of buf) c = crcTable[(c ^ byte) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: w }, () => [r, g, b]).flat())]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0)),
  ]);
}

export const PNG_BYTES = makePng(640, 480, [211, 84, 0]);
