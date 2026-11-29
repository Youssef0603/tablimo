import { expect, test } from "@playwright/test";

/** Chrome DevTools "Slow 3G": 400 kbps down, 400 ms RTT (x5 latency factor). */
test("menu first view on Slow 3G", async ({ page }) => {
  test.setTimeout(60_000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 2000, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const start = Date.now();
  await page.goto("/chez-tantie-awa", { waitUntil: "commit" });
  await expect(page.getByRole("heading", { level: 1, name: "Chez Tantie Awa" })).toBeVisible({ timeout: 30_000 });
  const firstView = Date.now() - start;
  await expect(page.getByRole("button", { name: "Garba", exact: true }).last()).toBeAttached();
  const fcp = await page.evaluate(() => performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1);
  console.log(`Slow 3G: menu heading visible after ${firstView} ms, FCP ${Math.round(fcp)} ms`);
  expect(firstView).toBeLessThan(12_000);
});
