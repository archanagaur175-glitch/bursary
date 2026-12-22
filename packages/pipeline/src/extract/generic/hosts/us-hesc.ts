import type { GenericHostConfig } from "../config.js";

/** US-04 — New York State Higher Education Services Corporation (approved 2026-12-20). */
export const US_HESC_CONFIG: GenericHostConfig = {
  id: "us-hesc",
  hosts: ["hesc.ny.gov"],
  discoverSelector: "main",
  detailPatterns: [
    /^\/find-aid\/nys-grants-scholarships\/[^/]+\/?$/,
    /^\/(?:merit|regents|SAE|vta)\/?$/,
  ],
  contentSelector: "main#main-content",
  titleSelector: "main h1",
  summarySelector: "main p",
  providerName: "New York State Higher Education Services Corporation",
  providerCountry: "US",
  providerUrl: "https://hesc.ny.gov/",
  dayFirst: false,
};
