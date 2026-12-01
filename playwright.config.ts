import { defineConfig, devices } from "@playwright/test";

// E2E: изисква работещ сайт с мигрирана и заредена база (npm run db:migrate && npm run db:seed)
// и синхронизирани/тестови офиси. Пускане: E2E_BASE_URL=http://localhost:3000 npm run test:e2e
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  use: { baseURL: process.env.E2E_BASE_URL || "http://localhost:3000", trace: "retain-on-failure" },
  projects: [
    { name: "mobile", use: { ...devices["iPhone 13"], browserName: "chromium" } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
});
