// Playwright configuration for the Video Game Data Browser end-to-end tests.
//
// Playwright drives a real Chromium instance independently of any browser
// extension, starting the PHP built-in server itself (document root = public/)
// so the full stack — JS UI -> XHR -> PHP API -> MySQL — is exercised.
//
// Tests run serially with a single worker because they mutate the shared
// MySQL database; each test uses sentinel "E2E_" rows and cleans up after
// itself so the real 10-game collection is left untouched.
const { defineConfig, devices } = require("@playwright/test");

const PORT = 8099;
const BASE_URL = `http://127.0.0.1:${PORT}`;

module.exports = defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"], ["html", { open: "never" }]],
  timeout: 30000,
  use: {
    baseURL: BASE_URL,
    headless: true,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `php -S 127.0.0.1:${PORT} -t public`,
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 15000,
  },
});
