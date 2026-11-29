import { expect, test } from "@playwright/test";
import { loginWithPhone } from "./helpers";

test.describe("Arabic", () => {
  test("diner switches the menu to Arabic: right-to-left, Arabic dishes, French WhatsApp order", async ({ page }) => {
    await page.goto("/le-cedre?t=T1");
    await page.getByRole("button", { name: "العربية" }).click();
    await expect(page.locator('[dir="rtl"][lang="ar"]').first()).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: "مقبلات باردة" })).toBeVisible();
    await expect(page.getByText("طبق اليوم").first()).toBeVisible();
    await page.getByRole("button", { name: "أضف حمّص" }).last().click();
    await page.getByRole("button", { name: /اختياري/ }).click();
    const href = decodeURIComponent((await page.getByRole("link", { name: "اطلب عبر واتساب" }).getAttribute("href"))!);
    // The restaurant receives the order in French (its staff's language).
    expect(href).toContain("• 1 × Houmous");
    expect(href).toContain("Table : T1");
  });

  test("Arabic choice is remembered and ?lang=ar links open in Arabic", async ({ page }) => {
    await page.goto("/cafe-du-plateau?lang=ar");
    await expect(page.getByRole("heading", { name: "قهوة وشاي" })).toBeVisible();
    await page.goto("/chez-tantie-awa");
    await expect(page.getByRole("heading", { name: "مشاوي" })).toBeVisible();
    await page.getByRole("button", { name: "Français" }).click();
    await expect(page.getByRole("heading", { name: "Grillades" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  });

  test("search works with Arabic and without diacritics", async ({ page }) => {
    await page.goto("/le-cedre?lang=ar");
    await page.getByRole("button", { name: "ابحث عن طبق" }).click();
    await page.getByPlaceholder("ابحث عن طبق").fill("حمص");
    await expect(page.getByRole("button", { name: "حمّص", exact: true }).last()).toBeVisible();
  });

  test("owner signs in and uses the dashboard in Arabic", async ({ page }) => {
    await page.goto("/connexion?lang=ar");
    await page.locator("form[data-ready]").waitFor();
    await expect(page.getByRole("heading", { name: /أهلاً بعودتك/ })).toBeVisible();
    await expect(page.locator('[dir="rtl"]').first()).toBeVisible();
    await page.getByLabel("رقم الهاتف").fill("07 07 11 22 33");
    await page.getByLabel("كلمة المرور", { exact: true }).fill("tablimo-demo");
    await page.getByRole("button", { name: "تسجيل الدخول" }).click();
    await page.waitForURL(/\/dashboard\//);
    await expect(page.getByRole("link", { name: "الرئيسية" })).toBeVisible();
    await expect(page.getByRole("link", { name: "الإعدادات" })).toBeVisible();
    await page.screenshot({ path: "test-results/screens/ar-dash-home.png" });
    // Switch back to French from the settings
    await page.goto("/dashboard/b0000000-0000-4000-8000-000000000001/reglages");
    await page.getByRole("button", { name: "Français" }).click();
    await expect(page.getByRole("heading", { name: "Réglages" })).toBeVisible();
  });

  test("Arabic landing page", async ({ page }) => {
    await page.goto("/ar");
    await expect(page.locator("main")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("قائمة طعام");
    await expect(page.getByRole("link", { name: "أنشئ قائمتي" }).first()).toHaveAttribute("href", /lang=ar/);
    await page.screenshot({ path: "test-results/screens/ar-landing.png", fullPage: true });
  });
});

test("owner adds an Arabic name to a dish; diners see it in Arabic", async ({ page, browser }) => {
  await loginWithPhone(page, "07 07 11 22 33", "/dashboard");
  const stamp = Date.now().toString(36);
  await page.goto("/dashboard/b0000000-0000-4000-8000-000000000001/menu/plat/nouveau");
  await page.getByLabel("Nom du plat").fill(`Brochettes ${stamp}`);
  await page.getByLabel("Prix").fill("2500");
  await page.getByRole("button", { name: /Ajouter les traductions/ }).click();
  await page.getByLabel("Nom en arabe (facultatif)").fill(`أسياخ ${stamp}`);
  await page.getByRole("button", { name: "Ajouter le plat" }).click();
  await expect(page.getByRole("heading", { name: "Mon menu" })).toBeVisible();
  const diner = await (await browser.newContext({ viewport: { width: 360, height: 800 } })).newPage();
  await expect.poll(async () => {
    await diner.goto("/chez-tantie-awa?lang=ar");
    return diner.getByRole("button", { name: `أسياخ ${stamp}`, exact: true }).count();
  }, { timeout: 10_000 }).toBeGreaterThan(0);
});
