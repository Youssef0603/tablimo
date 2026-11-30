import { expect, test } from "@playwright/test";
import { loginWithEmail, loginWithPhone } from "./helpers";

test.describe.configure({ mode: "serial" });

test("non-admins get a 404 on /admin", async ({ page }) => {
  await loginWithPhone(page, "07 07 11 22 33", "/dashboard");
  const res = await page.goto("/admin");
  expect(res?.status()).toBe(404);
});

test("admin: create on behalf, record payment, support mode (audited), suspend", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const stamp = Date.now().toString(36);
  await loginWithEmail(page, "admin@tablimo.test", "/admin");
  await expect(page.getByRole("heading", { name: /Restaurants/ })).toBeVisible();
  await expect(page.getByText("Chez Tantie Awa")).toBeVisible();
  await page.screenshot({ path: "test-results/screens/admin-list.png", fullPage: true });

  await page.getByRole("link", { name: "Nouveau restaurant" }).first().click();
  await page.getByLabel("Nom du restaurant").fill(`Garbadrome ${stamp}`);
  await page.getByLabel("E-mail").fill(`owner-${stamp}@test.tablimo.dev`);
  await page.getByRole("button", { name: "Créer le restaurant" }).click();
  await expect(page.getByText("Mot de passe temporaire")).toBeVisible();
  const temp = (await page.locator("dd.font-mono").textContent())!.trim();
  expect(temp).toMatch(/^[a-z]+-\d{4}$/);
  await page.getByRole("button", { name: "Ouvrir le restaurant" }).click();
  await expect(page.getByRole("heading", { name: `Garbadrome ${stamp}` })).toBeVisible();
  await expect(page.getByText(`owner-${stamp}@test.tablimo.dev`)).toBeVisible();

  // Manual payment (single plan), paid until +1 month
  await page.getByRole("button", { name: "Enregistrer le paiement" }).click();
  await expect(page.getByText("Paiement enregistré")).toBeVisible();
  await expect(page.getByText("subscription.payment_recorded")).toBeVisible();
  await page.screenshot({ path: "test-results/screens/admin-restaurant.png", fullPage: true });

  // Support mode
  await page.getByRole("button", { name: /Plats et prix/ }).click();
  await expect(page.getByText(/Mode support/)).toBeVisible();
  await page.goto("/admin/journal");
  await expect(page.getByText("support.impersonate").first()).toBeVisible();

  // Suspend Le Cèdre -> public menu goes 404, then reactivate
  await page.goto("/admin?q=cedre");
  await page.getByRole("link", { name: /Le Cèdre/ }).click();
  await page.getByRole("switch", { name: "Restaurant actif" }).click();
  await expect(page.getByText("Suspendu", { exact: true }).first()).toBeVisible();
  const diner = await (await browser.newContext()).newPage();
  await expect.poll(async () => (await diner.goto("/le-cedre"))?.status(), { timeout: 10_000 }).toBe(404);
  await page.getByRole("switch", { name: "Restaurant actif" }).click();
  await expect(page.getByText("Réactivé")).toBeVisible();
  await expect.poll(async () => (await diner.goto("/le-cedre"))?.status(), { timeout: 10_000 }).toBe(200);
});

test("admin: one plan, editable data", async ({ page }) => {
  await loginWithEmail(page, "admin@tablimo.test", "/admin/formules");
  await expect(page.getByRole("heading", { name: "Formules" })).toBeVisible();
  const names = await page.getByLabel("Nom affiché").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  expect(names.filter(Boolean)).toEqual(["Tablimo"]); // + the empty "new plan" form
  expect(names).not.toContain("Gratuit");
});
