import type { GenericHostConfig } from "../config.js";

/** US-06 — Washington Student Achievement Council (approved 2026-12-20). */
export const US_WSAC_CONFIG: GenericHostConfig = {
  id: "us-wsac",
  hosts: ["wsac.wa.gov"],
  discoverSelector: "main",
  detailPatterns: [
    /^\/(?:wcg|washington-college-grant|college-bound|state-work-study|passport-to-careers|wcg-apprentices|american-indian-endowed-scholarship|WAVE|aerospace-loan-program|teachers|health-professionals|national-guard|tuition-waiver-veterans-dependents)\/?$/,
  ],
  contentSelector: "main#main-content",
  titleSelector: "main h1",
  summarySelector: "main#main-content",
  providerName: "Washington Student Achievement Council",
  providerCountry: "US",
  providerUrl: "https://wsac.wa.gov/",
  dayFirst: false,
};
