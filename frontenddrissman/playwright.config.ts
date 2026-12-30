import { defineConfig, devices } from "@playwright/test";

const port = 3000;
const isCI = Boolean(process.env.CI);
const fakeKernelPort = 8089;
const fakeKernel = `http://127.0.0.1:${fakeKernelPort}`;

// En CI, l'application est déjà construite (`npm run build` précède `npm run e2e` dans `verify`).
export default defineConfig({
  testDir: "./tests/e2e",
  // En développement, Next compile chaque route au premier appel : l'attente est allongée hors CI.
  expect: { timeout: isCI ? 5_000 : 20_000 },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "on-first-retry"
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node scripts/fake-kernel.mjs",
      url: `${fakeKernel}/health`,
      // Chaque connexion reçoit ses propres données : les tests ne se gênent pas (voir scripts/fake-store.mjs).
      env: { FAKE_KERNEL_PORT: String(fakeKernelPort), FAKE_DEMO_MODE: "isolated" },
      reuseExistingServer: !isCI
    },
    {
      command: isCI ? "npm run start" : "npm run dev",
      url: `http://localhost:${port}`,
      // /dev/ui répond 404 en production : le serveur de test (next start en CI) l'active explicitement.
      // La connexion et le backend pointent vers le faux Kernel.
      env: {
        ENABLE_DEV_UI: "true",
        AUTH_PROVIDER: "fake",
        ALLOW_FAKE_AUTH: "true",
        // Aucun test ne doit atteindre le vrai Kernel, quel que soit le .env.local.
        KERNEL_ALLOWED_PATH_PREFIXES: "",
        FAKE_KERNEL_URL: fakeKernel,
        DRISSMAN_API_URL: fakeKernel,
        APP_BASE_URL: `http://localhost:${port}`
      },
      reuseExistingServer: !isCI,
      timeout: 120_000
    }
  ]
});
