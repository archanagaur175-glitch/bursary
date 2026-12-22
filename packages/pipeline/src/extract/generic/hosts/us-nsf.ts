import type { GenericHostConfig } from "../config.js";

/** US-01 — U.S. National Science Foundation (approved 2026-12-20). */
export const US_NSF_CONFIG: GenericHostConfig = {
  id: "us-nsf",
  hosts: ["www.nsf.gov"],
  discoverSelector: "main",
  detailPatterns: [
    /^\/funding\/initiatives\/[^/]+\/?$/,
    /^\/funding\/opportunities\/[^/]+\/?$/,
    /^\/cise-graduate-fellowships\/?$/,
    /^\/tip\/intern\/?$/,
  ],
  contentSelector: "main",
  titleSelector: "h1",
  summarySelector: "main p",
  providerName: "U.S. National Science Foundation",
  providerCountry: "US",
  providerUrl: "https://www.nsf.gov/",
  dayFirst: false,
};
