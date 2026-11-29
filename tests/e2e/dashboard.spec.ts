import { expect, test } from "@playwright/test";
import { freshPhone, loginWithEmail, loginWithPhone, PNG_BYTES, recordPayment, signUpWithPhone } from "./helpers";

test.describe.configure({ mode: "serial" });

test("owner journey: create restaurant, add dish with photo, publish, edit price — public menu updates", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const name = `Maquis Test ${Date.now().toString(36)}`;
  await signUpWithPhone(page, freshPhone(), "Owner Test");
  await expect(page).toHaveURL(/\/dashboard\/nouveau/);

  // Onboarding
  await page.getByLabel("Nom du restaurant").fill(name);
  await expect(page.getByText("✓ Disponible")).toBeVisible();
  await page.getByLabel("Numéro WhatsApp pour les commandes").fill("07 11 22 33 44");
  await page.getByRole("button", { name: "Créer mon restaurant" }).click();
  await expect(page.getByText("Bien démarrer")).toBeVisible();
  const rid = page.url().split("/dashboard/")[1]!.split(/[/?]/)[0]!;

  // Add a dish with a photo
  await page.getByRole("link", { name: "Ajouter un plat" }).first().click();
  await page.getByLabel("Nom du plat").fill("Garba spécial");
  await page.getByLabel("Prix").fill("1500");
  await page.locator('input[type="file"]').setInputFiles({ name: "garba.png", mimeType: "image/png", buffer: PNG_BYTES });
  await expect(page.getByRole("button", { name: "Changer : Photo du plat" })).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Pimenté" }).click();
  await page.getByRole("button", { name: "Ajouter le plat" }).click();
  await expect(page.getByRole("heading", { name: "Mon menu" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Garba spécial 1 500 FCFA/ })).toBeVisible();
  await expect(page.locator('img[src*="/dish/"]')).toHaveCount(1);

  // Publish
  await page.getByRole("link", { name: "Accueil" }).click();
  await page.getByRole("switch", { name: "Menu en ligne" }).click();
  await expect(page.getByText("Menu publié")).toBeVisible();
  // Paid-only: published but not paid -> offline, with a clear call to activate.
  await expect(page.getByText("Votre menu n'est pas en ligne")).toBeVisible();
  await expect(page.getByRole("link", { name: /Activer mon menu · dès [\d\s]+FCFA\/mois/ })).toBeVisible();
  await page.getByRole("link", { name: /Activer mon menu/ }).click();
  await expect(page.getByRole("heading", { name: "Abonnement" })).toBeVisible();
  await expect(page.getByRole("link", { name: /J'ai payé — prévenir Tablimo/ })).toHaveAttribute("href", /wa\.me/);
  // The team records the Wave payment (admin) -> the menu goes online.
  await recordPayment(rid);
  await page.goto(`/dashboard/${rid}`);
  await expect(page.getByText("Vos clients voient votre menu")).toBeVisible();

  // Public menu (separate, signed-out browser)
  const slug = (await page.getByText(/\/maquis-test-/).first().textContent())!.split("/").pop()!.trim();
  const diner = await (await browser.newContext({ viewport: { width: 360, height: 800 } })).newPage();
  await diner.goto(`/${slug}`);
  // …then publishing makes it available (cached 404 purged).
  await page.getByRole("switch", { name: "Menu en ligne" }).click();
  await expect(page.getByText("Menu retiré")).toBeVisible();
  await expect.poll(async () => (await diner.goto(`/${slug}`))?.status(), { timeout: 10_000 }).toBe(404);
  await page.getByRole("switch", { name: "Menu en ligne" }).click();
  await expect(page.getByText("Menu publié").last()).toBeVisible();
  await expect.poll(async () => (await diner.goto(`/${slug}`))?.status(), { timeout: 10_000 }).toBe(200);
  await expect(diner.getByRole("heading", { level: 1, name })).toBeVisible();
  const garbaRow = diner.locator("li").filter({ has: diner.getByRole("button", { name: /^Garba spécial/ }) }).last();
  await expect(garbaRow).toContainText(/1\s500\sFCFA/);
  await expect(diner.locator('img[src*=".webp"], img[src*=".jpg"]').first()).toBeVisible();

  // Quick action: change price (≤ 2 taps from home)
  await page.getByRole("link", { name: "Changer un prix" }).click();
  await page.getByRole("button", { name: /Garba spécial/ }).click();
  await page.getByLabel("Nouveau prix").fill("2000");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Prix mis à jour")).toBeVisible();

  // Quick action: sold out
  await page.goto(`/dashboard/${rid}/disponibilite`);
  await page.getByRole("switch", { name: "Garba spécial" }).click();
  await expect(page.getByText("Garba spécial : épuisé")).toBeVisible();

  // Cache invalidated: the public menu shows the new price and sold-out state
  await expect.poll(async () => { await diner.reload(); return garbaRow.textContent(); }, { timeout: 10_000 }).toMatch(/2\s000\sFCFA/);
  await expect(diner.getByRole("button", { name: /Garba spécial — Épuisé/ })).toBeVisible();
});

test("menu of the day appears on the public menu", async ({ page }) => {
  await loginWithEmail(page, "marie@tablimo.test", "/dashboard");
  await page.getByRole("link", { name: "Menu du jour" }).click();
  await page.getByRole("button", { name: "Ajouter au menu du jour" }).click();
  await page.getByLabel("Titre", { exact: true }).fill("Brunch du samedi");
  await page.getByLabel("Prix (facultatif)").fill("6500");
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(page.getByText("Ajouté au menu du jour")).toBeVisible();
  await page.goto("/cafe-du-plateau");
  await expect(page.getByText("Brunch du samedi")).toBeVisible();
  // clean up
  await page.goto("/dashboard");
  await page.getByRole("link", { name: "Menu du jour" }).click();
  await page.getByRole("button", { name: "Retirer Brunch du samedi" }).click();
  await expect(page.getByText("Retiré")).toBeVisible();
});

test("editor cannot open restaurant settings", async ({ page }) => {
  await loginWithEmail(page, "koffi@tablimo.test", "/dashboard");
  await page.goto("/dashboard/b0000000-0000-4000-8000-000000000001/reglages");
  await expect(page.getByRole("heading", { name: "Réglages" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Informations/ })).toHaveCount(0);
  await page.goto("/dashboard/b0000000-0000-4000-8000-000000000001/reglages/infos");
  await expect(page.getByText("Accès réservé")).toBeVisible();
});

test("a user cannot open another restaurant's dashboard", async ({ page }) => {
  await loginWithEmail(page, "marie@tablimo.test", "/dashboard");
  const res = await page.goto("/dashboard/b0000000-0000-4000-8000-000000000001");
  expect(res?.status()).toBe(404);
});

test("screenshots: dashboard screens", async ({ page }) => {
  test.setTimeout(120_000);
  await loginWithPhone(page, "07 07 11 22 33", "/dashboard");
  const base = "/dashboard/b0000000-0000-4000-8000-000000000001";
  for (const [name, path] of [["dash-home", ""], ["dash-menu", "/menu"], ["dash-prix", "/prix"], ["dash-dispo", "/disponibilite"], ["dash-mdj", "/menu-du-jour"], ["dash-reglages", "/reglages"], ["dash-apparence", "/reglages/apparence"], ["dash-horaires", "/reglages/horaires"]] as const) {
    await page.goto(base + path);
    await page.waitForLoadState("load");
    await page.waitForTimeout(300);
    await page.screenshot({ path: `test-results/screens/${name}.png`, fullPage: true });
  }
  await page.goto(`${base}/menu`);
  await page.getByRole("link", { name: /Poulet braisé/ }).click();
  await page.getByRole("heading", { name: "Modifier le plat" }).waitFor();
  await page.screenshot({ path: "test-results/screens/dash-dish.png", fullPage: true });
});

test("QR screen downloads a print-ready PDF and table QR codes (Pro)", async ({ page }) => {
  await loginWithEmail(page, "karim@tablimo.test", "/dashboard");
  await page.goto("/dashboard/b0000000-0000-4000-8000-000000000002/qr");
  await expect(page.getByRole("img", { name: /QR code vers/ })).toBeVisible();
  const [pdf] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Télécharger le PDF à imprimer" }).click()]);
  expect(pdf.suggestedFilename()).toBe("qr-le-cedre-a6.pdf");
  const [tables] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Télécharger les 3 QR codes de table/ }).click()]);
  expect(tables.suggestedFilename()).toBe("qr-tables-le-cedre-a6.pdf");
  await page.screenshot({ path: "test-results/screens/dash-qr.png", fullPage: true });
});

test("free plan sees table QR codes as a Pro feature", async ({ page }) => {
  await loginWithEmail(page, "marie@tablimo.test", "/dashboard");
  await page.goto("/dashboard/b0000000-0000-4000-8000-000000000003/qr");
  await expect(page.getByText("Disponible avec la formule Pro.")).toBeVisible();
});

test("stats: KPIs, chart, top dishes, tables; free plan limited to 7 days", async ({ page }) => {
  await loginWithEmail(page, "karim@tablimo.test", "/dashboard");
  await page.goto("/dashboard/b0000000-0000-4000-8000-000000000002/stats?periode=30");
  await expect(page.getByText("Vues du menu")).toBeVisible();
  await expect(page.getByRole("img", { name: /Vues par jour/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Plats les plus consultés" })).toBeVisible();
  await expect(page.getByText("Table TERRASSE")).toBeVisible();
  await page.screenshot({ path: "test-results/screens/dash-stats.png", fullPage: true });
});

test("stats: Essentiel has 30 days of history, 90 days is Pro", async ({ page }) => {
  await loginWithEmail(page, "marie@tablimo.test", "/dashboard");
  await page.goto("/dashboard/b0000000-0000-4000-8000-000000000003/stats?periode=90");
  await expect(page.getByRole("link", { name: "7 jours" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: "30 jours" })).toBeVisible();
  await expect(page.getByText("90 j · Pro")).toBeVisible();
});
