import { deflateSync } from "node:zlib";
import { expect, type Page } from "@playwright/test";

const MAILPIT = "http://127.0.0.1:54324";

async function latestCodeFor(email: string, after: number): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}&limit=1`);
    const json = (await res.json()) as { messages: { ID: string; Created: string }[] };
    const m = json.messages?.[0];
    if (m && new Date(m.Created).getTime() >= after - 2000) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${m.ID}`)).json()) as { Text: string; HTML: string };
      const code = /(\d{6})/.exec(msg.Text || msg.HTML);
      if (code) return code[1]!;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`no email for ${email}`);
}

export async function loginWithEmail(page: Page, email: string, next = "/dashboard") {
  await page.goto(`/connexion?next=${encodeURIComponent(next)}`);
  await page.locator("form[data-ready]").waitFor();
  await page.getByRole("tab", { name: "E-mail" }).click();
  await page.getByLabel("Adresse e-mail").fill(email);
  let t = Date.now();
  await page.getByRole("button", { name: "Recevoir mon code" }).click();
  // Supabase allows one code per user per second: retry once if a previous test just asked.
  const codeField = page.getByLabel("Code à 6 chiffres");
  const limited = page.getByText("Trop de tentatives");
  await expect(codeField.or(limited)).toBeVisible();
  if (await limited.isVisible()) {
    await page.waitForTimeout(1500);
    t = Date.now();
    await page.getByRole("button", { name: "Recevoir mon code" }).click();
  }
  await expect(codeField).toBeVisible();
  await page.getByLabel("Code à 6 chiffres").fill(await latestCodeFor(email, t));
  await page.getByRole("button", { name: "Me connecter" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/connexion"));
}

export async function loginWithPhone(page: Page, phone: string, next = "/dashboard") {
  await page.goto(`/connexion?next=${encodeURIComponent(next)}`);
  await page.locator("form[data-ready]").waitFor();
  await page.getByLabel("Numéro de téléphone").fill(phone);
  await page.getByRole("button", { name: "Recevoir mon code" }).click();
  await page.getByLabel("Code à 6 chiffres").fill("123456");
  await page.getByRole("button", { name: "Me connecter" }).click();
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
