import type { GenericHostConfig } from "../config.js";

/** US-08 — Louisiana Office of Student Financial Assistance (approved 2026-12-20). */
export const US_LOSFA_CONFIG: GenericHostConfig = {
  id: "us-losfa",
  hosts: ["losfa.laregents.edu"],
  discoverSelector: "main",
  detailPatterns: [
    /^\/tops\/[^/]+\/?$/,
    /^\/paying-for-college\/scholarships-grants\/[^/]+\/?$/,
  ],
  excludePatterns: [
    /^\/tops\/?$/,
    /^\/paying-for-college\/scholarships-grants\/?$/,
    /^\/paying-for-college\/scholarships-grants\/other-scholarships\/?$/,
  ],
  contentSelector: "main#content",
  titleSelector: "main h1",
  summarySelector: "main p",
  providerName: "Louisiana Office of Student Financial Assistance",
  providerCountry: "US",
  providerUrl: "https://losfa.laregents.edu/",
  dayFirst: false,
  // The page lists the Louisiana National Guard Award beside the TOPS Tech
  // awards; its $600 book stipend is a separate programme's amount (CR-17).
  sentenceExcludePatterns: [
    /\bLA\s+National\s+Guard\b|\bLouisiana\s+National\s+Guard\b/i,
  ],
};
