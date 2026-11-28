import { test } from "@playwright/test";

const pages = [
  { name: "home", path: "/" },
  { name: "design", path: "/design" },
];

for (const p of pages) {
  test(`screenshot ${p.name}`, async ({ page }) => {
    await page.goto(p.path);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `test-results/screens/${p.name}.png`, fullPage: true });
  });
}
