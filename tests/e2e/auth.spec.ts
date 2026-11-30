import { expect, test } from "@playwright/test";
import { loginWithEmail, loginWithPhone } from "./helpers";

test("dashboard requires sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/connexion\?next=%2Fdashboard/);
});

test("no self-sign-up: the sign-in page sends newcomers to the WhatsApp request form", async ({ page }) => {
  await page.goto("/connexion?mode=inscription");
  await expect(page.getByRole("button", { name: "Créer mon compte" })).toHaveCount(0);
  await page.getByRole("link", { name: "Demander mon menu" }).click();
  await expect(page.getByLabel("Nom de votre restaurant")).toBeVisible();
});

test("wrong password shows an error; forgotten password goes to WhatsApp support", async ({ page }) => {
  await page.goto("/connexion");
  await page.locator("form[data-ready]").waitFor();
  await page.getByLabel("Numéro de téléphone").fill("07 07 11 22 33");
  await page.getByLabel("Mot de passe", { exact: true }).fill("pas-le-bon");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("Numéro ou mot de passe incorrect.")).toBeVisible();
  await page.getByRole("button", { name: "Mot de passe oublié ?" }).click();
  await expect(page.getByRole("link", { name: /Demander un nouveau mot de passe/ })).toHaveAttribute("href", /^https:\/\/wa\.me\//);
});

test("owner signs in with phone + password and lands on their dashboard", async ({ page }) => {
  await loginWithPhone(page, "07 07 11 22 33", "/dashboard");
  await expect(page).toHaveURL(/\/dashboard\/b0000000-0000-4000-8000-000000000001$/);
  await expect(page.getByRole("link", { name: "Changer un prix" })).toBeVisible();
  await expect(page.getByText("Vos clients voient votre menu")).toBeVisible();
});

test("sign in with e-mail + password", async ({ page }) => {
  await loginWithEmail(page, "marie@tablimo.test", "/dashboard");
  await expect(page).toHaveURL(/\/dashboard\/b0000000-0000-4000-8000-000000000003$/);
});
