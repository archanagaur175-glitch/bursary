import type { GenericHostConfig } from "../config.js";

/** US-10 — Next Steps Idaho (approved 2026-12-20). */
export const US_IDAHO_CONFIG: GenericHostConfig = {
  id: "us-idaho",
  hosts: ["nextsteps.idaho.gov"],
  discoverSelector: "main",
  detailPatterns: [/^\/resources\/idaho-opportunity-scholarship-awardees\/?$/],
  contentSelector: "main",
  titleSelector: "h1",
  summarySelector: "main p",
  providerName: "Next Steps Idaho",
  providerCountry: "US",
  providerUrl: "https://nextsteps.idaho.gov/",
  dayFirst: false,
};
