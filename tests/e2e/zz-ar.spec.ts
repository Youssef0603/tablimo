import { test } from "@playwright/test";
test("arabic screens", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("tablimo:locale", "ar"));
  for (const slug of ["le-cedre", "chez-tantie-awa"]) {
    await page.goto(`/${slug}`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(600);
    await page.screenshot({ path: `test-results/screens/ar-${slug}-1.png` });
    await page.mouse.wheel(0, 1300);
    await page.waitForTimeout(800);
    await page.screenshot({ path: `test-results/screens/ar-${slug}-2.png` });
  }
  await page.getByRole("button", { name: "دجاج مشوي", exact: true }).first().click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: "test-results/screens/ar-dish.png" });
});
