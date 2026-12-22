import type { GenericHostConfig } from "../config.js";

/** US-15 — University of Utah Financial Aid and Scholarships (approved 2026-12-20). */
export const US_UTAH_CONFIG: GenericHostConfig = {
  id: "us-utah",
  hosts: ["financialaid.utah.edu"],
  discoverSelector: "main",
  detailPatterns: [/^\/types-of-aid\/scholarships\/(?:freshman|transfer|current)\/[^/]+\.php$/],
  indexPatterns: [/^\/types-of-aid\/scholarships\/(?:freshman|transfer|current)\/index\.php$/],
  contentSelector: "main",
  titleSelector: "main h1",
  summarySelector: "main",
  providerName: "University of Utah",
  providerCountry: "US",
  providerUrl: "https://financialaid.utah.edu/",
  dayFirst: false,
};
