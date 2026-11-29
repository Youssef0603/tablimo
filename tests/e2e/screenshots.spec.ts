import { test } from "@playwright/test";

const pages = [
  { name: "home", path: "/" },
  { name: "design", path: "/design" },
  { name: "connexion", path: "/connexion" },
  { name: "menu-maquis", path: "/chez-tantie-awa" },
  { name: "menu-libanais", path: "/le-cedre" },
  { name: "menu-cafe", path: "/cafe-du-plateau" },
  { name: "menu-404", path: "/inconnu-xyz" },
];

for (const p of pages) {
  test(`screenshot ${p.name}`, async ({ page }) => {
    await page.goto(p.path);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `test-results/screens/${p.name}.png`, fullPage: p.name !== "menu-maquis" });
    if (p.name === "menu-maquis") {
      await page.screenshot({ path: `test-results/screens/${p.name}-fold.png` });
      await page.mouse.wheel(0, 900);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `test-results/screens/${p.name}-scrolled.png` });
      await page.getByRole("button", { name: /^Poulet braisé/ }).click();
      await page.waitForTimeout(400);
      await page.screenshot({ path: `test-results/screens/${p.name}-dish.png` });
    }
  });
}
