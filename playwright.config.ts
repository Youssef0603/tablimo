import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  // Tests share one seeded database and one Mailpit inbox: run serially for determinism.
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Galaxy S9+"],
    viewport: { width: 360, height: 800 },
    locale: "fr-CI",
  },
  projects: [{ name: "phone", use: { browserName: "chromium" } }],
  webServer: {
    command: `pnpm start -p ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
