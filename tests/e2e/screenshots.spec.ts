import { test } from "@playwright/test";
import { loginWithPhone } from "./helpers";

const shot = (name: string) => `test-results/screens/${name}.png`;

for (const [name, path] of [["home", "/"], ["connexion", "/connexion"], ["menu-404", "/inconnu-xyz"]] as const) {
  test(`screenshot ${name}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: shot(name), fullPage: true });
  });
}

for (const [name, slug, dish] of [["maquis", "chez-tantie-awa", "Poulet braisé"], ["libanais", "le-cedre", "Chich taouk"], ["cafe", "cafe-du-plateau", "Cappuccino"]] as const) {
  test(`screenshot menu ${name}`, async ({ page }) => {
    await page.goto(`/${slug}`);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: shot(`menu-${name}-1`) });
    for (const i of [2, 3]) {
      await page.mouse.wheel(0, 760);
      await page.waitForTimeout(700);
      await page.screenshot({ path: shot(`menu-${name}-${i}`) });
    }
    await page.getByRole("button", { name: dish, exact: true }).first().click();
    await page.waitForTimeout(900);
    await page.screenshot({ path: shot(`menu-${name}-dish`) });
  });
}

test("screenshot selection", async ({ page }) => {
  await page.goto("/chez-tantie-awa");
  await page.getByRole("button", { name: "Ajouter Garba" }).last().click();
  await page.getByRole("button", { name: "Ajouter Alloco poulet" }).last().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: shot("menu-cart-bar") });
  await page.getByRole("button", { name: /Ma sélection/ }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: shot("menu-cart-sheet") });
});

test("screenshot dashboard", async ({ page }) => {
  test.setTimeout(90_000);
  await loginWithPhone(page, "07 07 11 22 33", "/dashboard");
  const base = "/dashboard/b0000000-0000-4000-8000-000000000001";
  for (const [name, p] of [["dash-home", ""], ["dash-menu", "/menu"], ["dash-prix", "/prix"], ["dash-reglages", "/reglages"], ["dash-apparence", "/reglages/apparence"], ["dash-abonnement", "/reglages/formule"]] as const) {
    await page.goto(base + p);
    await page.waitForLoadState("load");
    await page.waitForTimeout(500);
    await page.screenshot({ path: shot(name), fullPage: name !== "dash-home" });
  }
});
