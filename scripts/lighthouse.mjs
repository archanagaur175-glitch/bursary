/**
 * Lighthouse CI with the Chromium Playwright already installed.
 *
 * `chrome-launcher` would otherwise search the machine for Chrome, which
 * differs between a laptop and a CI runner. Resolving Playwright's own binary
 * makes the measured browser — and therefore the scores — reproducible.
 */
import { spawnSync } from "node:child_process";

import { chromium } from "@playwright/test";

const executablePath = chromium.executablePath();
console.log(`Lighthouse using ${executablePath}`);

const result = spawnSync(
  process.platform === "win32" ? "pnpm.cmd" : "pnpm",
  ["exec", "lhci", "autorun"],
  {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, CHROME_PATH: executablePath },
  },
);

if (result.error) {
  console.error(`FAIL: could not start Lighthouse CI: ${result.error.message}`);
  process.exit(1);
}

if (result.signal) {
  console.error(`FAIL: Lighthouse CI stopped by ${result.signal}`);
}

process.exit(result.status ?? 1);
