import type { GenericHostConfig } from "../config.js";

/** US-07 — Alabama Commission on Higher Education (approved 2026-12-20). */
export const US_ACHE_CONFIG: GenericHostConfig = {
  id: "us-ache",
  hosts: ["sp.ache.edu"],
  discoverSelector: 'div[data-elementor-type="wp-page"]',
  detailPatterns: [
    /^\/(?:asap|asgp|angeap|amstep|lasea|atlap|pofseap|reengage)\/?$/,
    /^\/law-enforcement-officers-scholarship\/?$/,
  ],
  excludePatterns: [/^\/student-financial-aid\/?$/, /^\/student-financial-aid-terms\/?$/],
  contentSelector: 'div[data-elementor-type="wp-page"]',
  titleSelector: "h1",
  summarySelector: "p",
  providerName: "Alabama Commission on Higher Education",
  providerCountry: "US",
  providerUrl: "https://ache.edu/",
  dayFirst: false,
};
