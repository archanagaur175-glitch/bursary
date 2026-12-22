import type { GenericHostConfig } from "../config.js";

/** US-05 — Iowa Department of Education (approved 2026-12-20). */
export const US_IOWA_CONFIG: GenericHostConfig = {
  id: "us-iowa",
  hosts: ["educate.iowa.gov"],
  discoverSelector: "main",
  detailPatterns: [/^\/higher-ed\/financial-aid\/scholarships-grants\/[^/]+\/?$/],
  excludePaths: [
    "/higher-ed/financial-aid/scholarships-grants/state-financial-aid-awards-appeals",
    "/higher-ed/financial-aid/scholarships-grants/last-dollar/future-ready-mentoring",
  ],
  contentSelector: "main#main-content",
  titleSelector: "main h1",
  summarySelector: "main p",
  providerName: "Iowa Department of Education",
  providerCountry: "US",
  providerUrl: "https://educate.iowa.gov/",
  dayFirst: false,
};
