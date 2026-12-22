import type { GenericHostConfig } from "../config.js";

/** US-13 — University of Georgia Office of Student Financial Aid (approved 2026-12-20). */
export const US_UGA_CONFIG: GenericHostConfig = {
  id: "us-uga",
  hosts: ["osfa.uga.edu"],
  discoverSelector: "body",
  detailPatterns: [/^\/types-of-aid\/undergraduate\/scholarships\/[^/]+\/?$/],
  excludePaths: [
    "/types-of-aid/undergraduate/scholarships/academic-scholarships-2/",
    "/types-of-aid/undergraduate/scholarships/college-departmental-scholarships/",
    "/types-of-aid/undergraduate/scholarships/external-scholarships-ugrad/",
  ],
  contentSelector: ".main_content",
  titleSelector: "h1",
  summarySelector: ".main_content",
  providerName: "University of Georgia Office of Student Financial Aid",
  providerCountry: "US",
  providerUrl: "https://osfa.uga.edu/",
  dayFirst: false,
};
