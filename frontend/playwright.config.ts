import { defineConfig } from "@playwright/test";

// Uses the Microsoft Edge already installed on Windows, so no browser download is needed.
// To use Playwright's own Chromium instead: `npx playwright install chromium` and remove `channel`.
export default defineConfig({
  testDir: "./e2e", timeout: 60_000, fullyParallel: false, workers: 1, retries: 0, reporter: [["list"]],
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173", channel: process.env.E2E_CHANNEL ?? "msedge", trace: "retain-on-failure", screenshot: "only-on-failure" },
});
