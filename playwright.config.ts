import { defineConfig, devices } from "@playwright/test";

const webURL = "http://127.0.0.1:5173";
const apiURL = "http://127.0.0.1:3001";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["html", { outputFolder: "playwright-report", open: "never" }], ["list"]],
  use: {
    baseURL: webURL,
    trace: "on",
    screenshot: "only-on-failure",
    video: "retain-on-failure"
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } }
  ],
  webServer: [
    {
      command: "npm run dev -w apps/api",
      url: `${apiURL}/api/health`,
      env: { CORS_ORIGIN: webURL },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000
    },
    {
      command: "npm run dev -w apps/web",
      url: webURL,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000
    }
  ]
});
