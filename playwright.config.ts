import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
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
