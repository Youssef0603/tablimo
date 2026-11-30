import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { deflateSync } from "node:zlib";
import type { Page } from "@playwright/test";

config({ path: ".env.local", quiet: true });

export const DEMO_PASSWORD = "tablimo-demo";

/** What the team does in /admin after a Wave payment (shortcut for tests). Also purges the menu cache. */
export async function recordPayment(restaurantId: string, plan = "tablimo") {
  const svc = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const { error } = await svc.from("subscriptions").insert({ restaurant_id: restaurantId, plan_id: plan, status: "active", paid_until: "2099-01-01", amount_fcfa: 10000, payment_method: "wave" });
  if (error) throw error;
  const { data } = await svc.from("restaurants").select("slug").eq("id", restaurantId).single();
  await fetch("http://localhost:3100/api/revalidate", { method: "POST", headers: { "x-revalidate-secret": process.env.REVALIDATE_SECRET ?? "" }, body: JSON.stringify({ slug: data!.slug }) });
}

/** What the admin's "Menu en ligne" switch does (shortcut for tests). Also purges the menu cache. */
export async function setPublished(restaurantId: string, published: boolean) {
  const svc = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const { data, error } = await svc.from("restaurants").update({ published }).eq("id", restaurantId).select("slug").single();
  if (error) throw error;
  await fetch("http://localhost:3100/api/revalidate", { method: "POST", headers: { "x-revalidate-secret": process.env.REVALIDATE_SECRET ?? "" }, body: JSON.stringify({ slug: data.slug }) });
}

async function openLogin(page: Page, next: string) {
  await page.goto(`/connexion?next=${encodeURIComponent(next)}`);
  await page.locator("form[data-ready]").waitFor();
}

/** The platform admin signs in on the private admin page (username + password). */
export async function loginAdmin(page: Page, next = "/admin", username = "admin@tablimo.test", password = DEMO_PASSWORD) {
  await page.goto("/admin/connexion");
  await page.getByLabel("Nom d'utilisateur").fill(username);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((u) => u.pathname.startsWith("/admin") && !u.pathname.startsWith("/admin/connexion"));
  if (next !== "/admin") await page.goto(next);
}

export async function loginWithPhone(page: Page, phone: string, next = "/dashboard", password = DEMO_PASSWORD) {
  await openLogin(page, next);
  await page.getByLabel("Numéro de téléphone").fill(phone);
  await page.getByLabel("Mot de passe", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/connexion"));
}

/** What the team does in /admin: an owner account with an empty, unpaid restaurant. */
export async function createOwnerRestaurant(name: string) {
  const svc = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  const phone = `05${String(Date.now()).slice(-8)}`;
  const user = await svc.auth.admin.createUser({ email: `p225${phone}@phone.tablimo.com`, password: DEMO_PASSWORD, email_confirm: true, user_metadata: { phone: `+225${phone}` } });
  if (user.error) throw user.error;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const r = await svc.from("restaurants").insert({ name, slug, whatsapp: "+2250711223344", phone: "+2250711223344" }).select("id").single();
  if (r.error) throw r.error;
  const id = r.data.id as string;
  await svc.from("memberships").insert({ restaurant_id: id, user_id: user.data.user.id, role: "owner" }).throwOnError();
  await svc.from("branches").insert({ restaurant_id: id, name: "Établissement principal", slug: "principal", is_main: true }).throwOnError();
  await svc.from("categories").insert([{ restaurant_id: id, name_fr: "Plats", position: 1 }, { restaurant_id: id, name_fr: "Boissons", position: 2 }]).throwOnError();
  return { id, phone };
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
