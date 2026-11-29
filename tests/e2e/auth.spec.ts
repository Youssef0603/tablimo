import { expect, test } from "@playwright/test";
import { freshPhone, loginWithEmail, loginWithPhone, signUpWithPhone } from "./helpers";

test("dashboard requires sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/connexion\?next=%2Fdashboard/);
});

test("sign up with phone + password, no SMS: lands on onboarding", async ({ page }) => {
  await signUpWithPhone(page, freshPhone(), "Aminata Traoré");
  await expect(page).toHaveURL(/\/dashboard\/nouveau/);
  await expect(page.getByRole("heading", { name: "Créons votre menu" })).toBeVisible();
});

test("a phone number can only have one account", async ({ page }) => {
  const phone = freshPhone();
  await signUpWithPhone(page, phone);
  await page.context().clearCookies();
  await page.goto("/connexion?mode=inscription");
  await page.locator("form[data-ready]").waitFor();
  await page.getByLabel("Votre nom").fill("Autre");
  await page.getByLabel("Numéro de téléphone").fill(phone);
  await page.getByLabel("Mot de passe", { exact: true }).fill("motdepasse-456");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByText("Ce numéro a déjà un compte. Connectez-vous.")).toBeVisible();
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
