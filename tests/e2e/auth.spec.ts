import { expect, test } from "@playwright/test";

const MAILPIT = "http://127.0.0.1:54324";

async function latestCodeFor(email: string): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}&limit=1`);
    const json = (await res.json()) as { messages: { ID: string }[] };
    if (json.messages?.[0]) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${json.messages[0].ID}`)).json()) as { Text: string; HTML: string };
      const m = /(\d{6})/.exec(msg.Text || msg.HTML);
      if (m) return m[1]!;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("no email");
}

test("dashboard requires sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/connexion\?next=%2Fdashboard/);
});

test("sign in with phone OTP (new user sees onboarding empty state)", async ({ page }) => {
  await page.goto("/connexion");
  await page.locator("form[data-ready]").waitFor();
  await page.getByLabel("Numéro de téléphone").fill("07 00 00 00 01");
  await page.getByRole("button", { name: "Recevoir mon code" }).click();
  await page.getByLabel("Code à 6 chiffres").fill("123456");
  await page.getByRole("button", { name: "Me connecter" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText("Aucun restaurant pour l'instant")).toBeVisible();
});

test("wrong code shows an error", async ({ page }) => {
  await page.goto("/connexion");
  await page.locator("form[data-ready]").waitFor();
  await page.getByLabel("Numéro de téléphone").fill("0700000002");
  await page.getByRole("button", { name: "Recevoir mon code" }).click();
  await page.getByLabel("Code à 6 chiffres").fill("000000");
  await page.getByRole("button", { name: "Me connecter" }).click();
  await expect(page.getByText("Code incorrect ou expiré.")).toBeVisible();
});

test("sign in with email code (seeded owner sees their restaurant)", async ({ page }) => {
  await page.goto("/connexion");
  await page.locator("form[data-ready]").waitFor();
  await page.getByRole("tab", { name: "E-mail" }).click();
  await page.getByLabel("Adresse e-mail").fill("awa@tablimo.test");
  await page.getByRole("button", { name: "Recevoir mon code" }).click();
  await expect(page.getByLabel("Code à 6 chiffres")).toBeVisible();
  const code = await latestCodeFor("awa@tablimo.test");
  await page.getByLabel("Code à 6 chiffres").fill(code);
  await page.getByRole("button", { name: "Me connecter" }).click();
  await expect(page.getByRole("heading", { name: "Mes restaurants" })).toBeVisible();
  await expect(page.getByText("Chez Tantie Awa")).toBeVisible();
  await expect(page.getByText("Propriétaire · En ligne")).toBeVisible();
  await page.screenshot({ path: "test-results/screens/dashboard.png", fullPage: true });
});
