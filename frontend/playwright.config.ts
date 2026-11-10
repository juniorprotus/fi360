import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.FI360_E2E_FRONTEND_URL;
if (!baseURL || new URL(baseURL).hostname !== "127.0.0.1") {
  throw new Error("Playwright requires the isolated local E2E frontend URL.");
}

const browserChannel = process.env.FI360_E2E_BROWSER_CHANNEL;
if (browserChannel !== "msedge") {
  throw new Error("FI360_E2E_BROWSER_CHANNEL must be set to 'msedge'; browser fallback is disabled.");
}

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
  ],
  outputDir: "test-results",
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },
  projects: [{
    name: "msedge",
    use: {
      ...devices["Desktop Chrome"],
      channel: browserChannel,
    },
  }],
});
