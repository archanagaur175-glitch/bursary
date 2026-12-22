import type { GenericHostConfig } from "../config.js";

/** US-11 — College Foundation of West Virginia (approved 2026-12-20). */
export const US_CFWV_CONFIG: GenericHostConfig = {
  id: "us-cfwv",
  hosts: ["www.cfwv.com"],
  discoverSelector: "main",
  detailPatterns: [/^\/financial-aid\/[^/]+\/?$/],
  excludePatterns: [/^\/financial-aid\/(?:college-savings|contact-financial-aid)\/?$/],
  contentSelector: "main",
  titleSelector: "main h1",
  summarySelector: "main p",
  providerName: "College Foundation of West Virginia",
  providerCountry: "US",
  providerUrl: "https://www.cfwv.com/",
  dayFirst: false,
};
