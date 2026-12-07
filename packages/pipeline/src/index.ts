/**
 * Sourcing pipeline boundary.
 *
 * `report` summarises a validated seed dataset. The fetching and verification
 * stages arrive in P1-T08 onwards; until then their CLI commands refuse to run
 * rather than pretending to work.
 */
export const PIPELINE_PACKAGE = "@bursary/pipeline";

export { formatSummary, summarizeDataset, type DatasetSummary } from "./report.js";
