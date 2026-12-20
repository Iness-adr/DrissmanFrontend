import { defineConfig, devices } from "@playwright/test";

const port = 3000;
const isCI = Boolean(process.env.CI);

// En CI, l'application est déjà construite (`npm run build` précède `npm run e2e` dans `verify`).
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "on-first-retry"
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: isCI ? "npm run start" : "npm run dev",
    url: `http://localhost:${port}`,
    // /dev/ui répond 404 en production : le serveur de test (next start en CI) l'active explicitement.
    env: { ENABLE_DEV_UI: "true" },
    reuseExistingServer: !isCI,
    timeout: 120_000
  }
});
