import type { GenericHostConfig } from "../config.js";

/** US-03 — Oak Ridge Institute for Science and Education (approved 2026-12-20). */
export const US_ORISE_CONFIG: GenericHostConfig = {
  id: "us-orise",
  hosts: ["orise.orau.gov"],
  discoverSelector: "main",
  detailPatterns: [
    /^\/internships-fellowships\/(?:undergraduates|graduates|recent-graduates|postdocs|faculty|research-programs)\.html$/,
    /^\/dodprograms\/?$/,
    /^\/afrl\/repperger-research\.html$/,
    /^\/nga\/?$/,
    /^\/HPCMP\/?$/,
    /^\/fda\/?$/,
    /^\/nih\/?$/,
    /^\/dhseducation\/hs-power\/default\.html$/,
    /^\/dhseducation\/srt\/default\.html$/,
    /^\/tsl\/?$/,
    /^\/epa\/?$/,
    /^\/dot\/?$/,
    /^\/ncses\/index\.html$/,
  ],
  indexPatterns: [/^\/internships-fellowships\/scholarships\.html$/],
  excludePaths: ["/internships-fellowships/connect.html"],
  contentSelector: "main#main-content",
  titleSelector: "main h1",
  summarySelector: "main p",
  providerName: "Oak Ridge Institute for Science and Education",
  providerCountry: "US",
  providerUrl: "https://orise.orau.gov/",
  dayFirst: false,
};
