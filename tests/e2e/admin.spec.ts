import { expect, test } from "@playwright/test";
import { loginWithEmail, loginWithPhone } from "./helpers";

test.describe.configure({ mode: "serial" });

test("non-admins are sent to the private admin sign-in", async ({ page }) => {
  await loginWithPhone(page, "07 07 11 22 33", "/dashboard");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/connexion$/);
});

test("admin: create a restaurant, record payment, owner view (audited), suspend", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const stamp = Date.now().toString(36);
  await loginWithEmail(page, "admin@tablimo.test", "/admin");
  await expect(page.getByRole("heading", { name: "Restaurants" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Chez Tantie Awa" })).toBeVisible();
  await page.screenshot({ path: "test-results/screens/admin-list.png", fullPage: true });

  await page.getByRole("link", { name: "Nouveau restaurant" }).first().click();
  await page.getByLabel("Nom du restaurant").fill(`Garbadrome ${stamp}`);
  await page.getByLabel("E-mail (facultatif)").fill(`owner-${stamp}@test.tablimo.dev`);
  await expect(page.getByText("✓ disponible")).toBeVisible();
  await page.getByRole("button", { name: "Créer le restaurant" }).click();
  await expect(page.getByText("Restaurant créé")).toBeVisible();
  const temp = (await page.locator("dd.font-mono").textContent())!.trim();
  expect(temp).toMatch(/^[a-z]+-\d{4}$/);
  await page.getByRole("link", { name: "Remplir le menu" }).click();
  await expect(page.getByRole("heading", { name: new RegExp(`Garbadrome ${stamp}`) })).toBeVisible();

  // Manual payment, paid until +1 month
  await page.getByRole("link", { name: "Abonnement" }).click();
  await page.getByRole("button", { name: "Enregistrer le paiement" }).click();
  await expect(page.getByText("Paiement enregistré")).toBeVisible();
  await page.getByRole("link", { name: "Aperçu" }).click();
  await expect(page.getByText("Paiement enregistré").first()).toBeVisible();
  await page.screenshot({ path: "test-results/screens/admin-restaurant.png", fullPage: true });

  // Owner view (support mode, audited)
  await page.getByRole("button", { name: "Vue propriétaire" }).click();
  await expect(page.getByText(/Mode support/)).toBeVisible();
  await page.goto("/admin/journal");
  await expect(page.getByText("Vue propriétaire ouverte").first()).toBeVisible();

  // Suspend Le Cèdre -> public menu goes 404, then reactivate
  await page.goto("/admin?q=cedre");
  await page.getByRole("link", { name: "Le Cèdre" }).click();
  await page.getByRole("link", { name: "Paramètres" }).click();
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
  await page.getByRole("link", { name: /Tablimo/ }).click();
  await expect(page.getByLabel("Nom de la formule")).toHaveValue("Tablimo");
});
