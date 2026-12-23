import type { GenericHostConfig } from "../config.js";

/** US-12 — UC Berkeley scholarships (approved 2026-12-20). */
export const US_BERKELEY_CONFIG: GenericHostConfig = {
  id: "us-berkeley",
  hosts: ["scholarships.berkeley.edu"],
  discoverSelector: "main",
  detailPatterns: [/^\/[^/]+\/?$/],
  excludePatterns: [
    /^\/(?:scholarships|scholarships-by-1st-year|scholarships-by-2nd-year|scholarships-by-3rd-year|scholarships-by-4th-5th-year|recent-graduates-alumni)\/?$/,
    /^\/(?:national-scholars|on-campus-resources|scholarship-databases|guidance|international-and-undocumented-students|people|search)\/?$/,
  ],
  titleExcludePatterns: [/\b(?:Honored|Receives|Received|Named|Selected|Awarded)\b/],
  contentSelector: "main",
  titleSelector: "h2.elementor-heading-title",
  summarySelector: ".elementor-widget-theme-post-content",
  providerName: "University of California, Berkeley",
  providerCountry: "US",
  providerUrl: "https://scholarships.berkeley.edu/",
  dayFirst: false,
};
