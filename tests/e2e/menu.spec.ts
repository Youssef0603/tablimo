import { expect, test, type Page } from "@playwright/test";

/** The list row of a dish (the row's button is an invisible overlay labelled with the dish name). */
const row = (page: Page, name: string) => page.locator("li").filter({ has: page.getByRole("button", { name, exact: true }) }).last();

test.describe("public diner menu", () => {
  test("renders restaurant, specials, categories and prices", async ({ page }) => {
    await page.goto("/chez-tantie-awa");
    await expect(page.getByRole("heading", { level: 1, name: "Chez Tantie Awa" })).toBeVisible();
    await expect(page.getByText("Menu du jour")).toBeVisible();
    await expect(page.getByText("Formule Kedjenou")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Grillades" })).toBeVisible();
    await expect(row(page, "Garba")).toContainText(/1\s000\sFCFA/);
    await expect(page.getByRole("heading", { name: "Les plus demandés" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Foutou banane.*Épuisé/ })).toBeVisible();
    await expect(page.getByText("Menu créé avec")).toHaveCount(0); // all plans are paid: no Tablimo branding
  });

  test("dark theme", async ({ page }) => {
    await page.goto("/le-cedre");
    await expect(page.locator('[data-theme="dark"]')).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1, name: "Le Cèdre" })).toBeVisible();
    await expect(page.getByText("Menu créé avec")).toHaveCount(0);
  });

  test("search filters dishes ignoring accents", async ({ page }) => {
    await page.goto("/chez-tantie-awa");
    await page.getByRole("button", { name: "Rechercher un plat" }).click();
    await page.getByPlaceholder("Rechercher un plat").fill("kedjenou");
    await expect(page.getByRole("button", { name: "Kedjenou de poulet", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Garba", exact: true })).toHaveCount(0);
    await page.getByPlaceholder("Rechercher un plat").fill("zzzz");
    await expect(page.getByText("Aucun plat pour « zzzz »")).toBeVisible();
  });

  test("switches to English", async ({ page }) => {
    await page.goto("/le-cedre");
    await page.getByRole("button", { name: "English", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Cold mezze" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Hummus", exact: true }).first()).toBeVisible();
  });

  test("selection builds a WhatsApp order with table number", async ({ page }) => {
    await page.goto("/chez-tantie-awa?t=12");
    await page.getByRole("button", { name: "Poulet braisé", exact: true }).first().click();
    const dialog = page.getByRole("dialog", { name: "Poulet braisé" });
    await dialog.getByText("Entier").click();
    await dialog.getByRole("button", { name: "Augmenter" }).click();
    await dialog.getByRole("button", { name: /Ajouter · 14\s000\sFCFA/ }).click();
    // One-tap add for a dish without options
    await page.getByRole("button", { name: "Ajouter Garba" }).last().click();
    await expect(page.getByRole("button", { name: "Ajouter Garba" }).last()).toHaveText("1");
    await page.getByRole("button", { name: /Ma sélection/ }).click();
    const link = page.getByRole("link", { name: "Commander sur WhatsApp" });
    const href = decodeURIComponent((await link.getAttribute("href"))!);
    expect(href).toContain("https://wa.me/2250707112233?text=");
    expect(href).toContain("• 2 × Poulet braisé (Entier) — 14 000 FCFA");
    expect(href).toContain("• 1 × Garba — 1 000 FCFA");
    expect(href).toContain("Total estimé : 15 000 FCFA");
    expect(href).toContain("Table : 12");
  });

  test("unavailable dish cannot be added", async ({ page }) => {
    await page.goto("/chez-tantie-awa");
    await page.getByRole("button", { name: /Foutou banane/ }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Épuisé aujourd'hui")).toBeVisible();
    await expect(dialog.getByRole("button", { name: /Ajouter/ })).toHaveCount(0);
  });

  test("unknown restaurant shows a friendly 404", async ({ page }) => {
    const res = await page.goto("/ce-restaurant-nexiste-pas");
    expect(res?.status()).toBe(404);
    await expect(page.getByText("Ce menu est introuvable")).toBeVisible();
  });

  test("first-view transfer stays under 500 KB on a typical phone (DPR 2.6)", async ({ browser }) => {
    for (const slug of ["chez-tantie-awa", "le-cedre", "cafe-du-plateau"]) {
      const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable");
      let bytes = 0;
      cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; });
      await page.goto(`/${slug}`, { waitUntil: "networkidle" });
      console.log(`${slug}: ${Math.round(bytes / 1024)} KB transferred`);
      expect(bytes).toBeLessThan(500 * 1024);
      await ctx.close();
    }
  });
});
