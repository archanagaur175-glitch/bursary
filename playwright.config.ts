import { defineConfig, devices } from "@playwright/test";

// Matches the default `siteUrl()` origin, which is the one Better Auth trusts.
const baseURL = "http://localhost:3000";

/**
 * The suite runs against the production build, not `next dev`: hydration
 * errors, streaming and the intercepted routes all behave differently there,
 * and `pnpm e2e` builds first. The server (and its seeded database) is the same
 * one Lighthouse measures.
 */
export default defineConfig({
  testDir: "./e2e",
  // The onboarding journey creates a real account; teardown removes it.
  globalTeardown: "./e2e/global-teardown.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [["github"], ["list"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: "pnpm --filter @bursary/web start",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
