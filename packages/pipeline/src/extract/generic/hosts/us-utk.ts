import type { GenericHostConfig } from "../config.js";

/** US-14 — University of Tennessee, Knoxville One Stop (approved 2026-12-20). */
export const US_UTK_CONFIG: GenericHostConfig = {
  id: "us-utk",
  hosts: ["onestop.utk.edu"],
  discoverSelector: "main",
  detailPatterns: [/^\/scholarships-financial-aid\/scholarships\/[^/]+\/?$/],
  indexPatterns: [
    /^\/scholarships-financial-aid\/scholarships\/(?:scholarships-for-continuing-undergraduate-students|transfer-students|competitive-scholarships|tri-star-scholarships)\/?$/,
  ],
  contentSelector: "main",
  titleSelector: "main h1",
  summarySelector: "main p",
  providerName: "University of Tennessee, Knoxville",
  providerCountry: "US",
  providerUrl: "https://onestop.utk.edu/",
  dayFirst: false,
};
