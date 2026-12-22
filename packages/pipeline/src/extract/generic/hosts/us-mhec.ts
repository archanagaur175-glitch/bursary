import type { GenericHostConfig } from "../config.js";

/** US-09 — Maryland Higher Education Commission (approved 2026-12-20). */
export const US_MHEC_CONFIG: GenericHostConfig = {
  id: "us-mhec",
  hosts: ["mhec.maryland.gov"],
  detailPatterns: [
    /^\/preparing\/Pages\/FinancialAid\/ProgramDescriptions\/(?:prog_gagrant|prog_ea|prog_cbeag|prog_2_plus_2|prog_ptgrant|prog_gradprof|prog_MDCommunityCollegePromiseScholarship|prog_delegate|prog_senatorial|prog_fire|prog_workforce|prog_WSSAG|prog_nonresnurs|fallentransportationworkers)\.aspx$/i,
    /^\/preparing\/Pages\/(?:25-26-Police-and-Probation|TeachingFellowsMDScholarship|prog_jackftolbert|prog_conroycryor|prog_vaic|prog_richardcollins)\.aspx$/i,
    /^\/preparing\/Pages\/FinancialAid\/CyberSecurity-Scholarship-Program\.aspx$/i,
  ],
  contentSelector: "main#mdgovMain",
  titleSelector: "h1.mdgov-section__heading",
  summarySelector: "main#mdgovMain",
  providerName: "Maryland Higher Education Commission",
  providerCountry: "US",
  providerUrl: "https://mhec.maryland.gov/",
  dayFirst: false,
};
