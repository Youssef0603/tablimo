import { expect, test } from "@playwright/test";

test.describe("public diner menu", () => {
  test("renders restaurant, specials, categories and prices", async ({ page }) => {
    await page.goto("/chez-tantie-awa");
    await expect(page.getByRole("heading", { level: 1, name: "Chez Tantie Awa" })).toBeVisible();
    await expect(page.getByText("Menu du jour")).toBeVisible();
    await expect(page.getByText("Formule Kedjenou")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Grillades" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Garba/ })).toContainText("1 000 FCFA");
    await expect(page.getByRole("button", { name: /Foutou banane.*Épuisé/ })).toBeVisible();
    await expect(page.getByText("Menu créé avec")).toBeVisible();
  });

  test("hides branding on paid plan", async ({ page }) => {
    await page.goto("/le-cedre");
    await expect(page.getByRole("heading", { level: 1, name: "Le Cèdre" })).toBeVisible();
    await expect(page.getByText("Menu créé avec")).toHaveCount(0);
  });

  test("search filters dishes ignoring accents", async ({ page }) => {
    await page.goto("/chez-tantie-awa");
    await page.getByRole("button", { name: "Rechercher un plat" }).click();
    await page.getByPlaceholder("Rechercher un plat").fill("kedjenou");
    await expect(page.getByRole("button", { name: /^Kedjenou de poulet/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Garba/ })).toHaveCount(0);
    await page.getByPlaceholder("Rechercher un plat").fill("zzzz");
    await expect(page.getByText("Aucun plat pour « zzzz »")).toBeVisible();
  });

  test("switches to English", async ({ page }) => {
    await page.goto("/le-cedre");
    await page.getByRole("button", { name: "en", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Cold mezze" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Hummus/ })).toBeVisible();
  });

  test("selection builds a WhatsApp order with table number", async ({ page }) => {
    await page.goto("/chez-tantie-awa?t=12");
    await page.getByRole("button", { name: /^Poulet braisé/ }).click();
    const dialog = page.getByRole("dialog", { name: "Poulet braisé" });
    await dialog.getByText("Entier").click();
    await dialog.getByRole("button", { name: "Augmenter" }).click();
    await expect(dialog.getByText("14 000 FCFA", { exact: true })).toBeVisible();
    await dialog.getByRole("button", { name: "Ajouter à ma sélection" }).click();
    await page.getByRole("button", { name: /^Garba/ }).click();
    await page.getByRole("dialog", { name: "Garba" }).getByRole("button", { name: "Ajouter à ma sélection" }).click();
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
    await expect(page.getByRole("dialog").getByRole("button", { name: "Épuisé aujourd'hui" })).toBeDisabled();
  });

  test("unknown restaurant shows a friendly 404", async ({ page }) => {
    const res = await page.goto("/ce-restaurant-nexiste-pas");
    expect(res?.status()).toBe(404);
    await expect(page.getByText("Ce menu est introuvable")).toBeVisible();
  });

  test("page weight stays well under 500 KB", async ({ page }) => {
    let bytes = 0;
    page.on("response", async (r) => {
      const len = Number(r.headers()["content-length"] ?? 0);
      bytes += len || (await r.body().catch(() => Buffer.alloc(0))).length;
    });
    await page.goto("/le-cedre", { waitUntil: "networkidle" });
    expect(bytes).toBeLessThan(500 * 1024);
  });
});
