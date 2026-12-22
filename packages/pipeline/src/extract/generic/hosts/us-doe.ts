import type { GenericHostConfig } from "../config.js";

/** US-02 — U.S. Department of Energy (approved 2026-12-20). */
export const US_DOE_CONFIG: GenericHostConfig = {
  id: "us-doe",
  hosts: ["www.energy.gov"],
  discoverSelector: "main",
  detailPatterns: [
    /^\/cmei\/find-careers-cmei\/?$/,
    /^\/careers\/students-recent-graduates\/?$/,
    /^\/hgeo\/hgeo-employment-opportunities\/?$/,
  ],
  contentSelector: "main#main-content",
  titleSelector: "main h1",
  summarySelector: "main p",
  providerName: "U.S. Department of Energy",
  providerCountry: "US",
  providerUrl: "https://www.energy.gov/",
  dayFirst: false,
};
