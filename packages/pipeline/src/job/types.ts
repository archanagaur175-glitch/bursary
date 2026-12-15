/**
 * Types for the scheduled pipeline job.
 *
 * The job is the database side of the sourcing pipeline: it crawls the approved
 * registry, hands pages to the extractor/verifier chain, persists what the chain
 * proved and runs rollover over the live catalogue. Every stage reports counts
 * so a cron log says what happened without exposing a connection string.
 */
import type { createDatabase } from "@bursary/db";
import type { SourceDefinition } from "@bursary/schema";

import type { Extractor } from "../extract/types.js";

export type PipelineDatabase = ReturnType<typeof createDatabase>["db"];

export type DocumentOutcome = "parsed" | "unchanged" | "skipped" | "failed";

export interface CrawledDocumentSummary {
  source: string;
  url: string;
  outcome: DocumentOutcome;
  status: number | null;
  contentHash: string | null;
  error: string | null;
}

export interface PipelineJobSummary {
  sources: number;
  crawled: number;
  parsed: number;
  unchanged: number;
  skipped: number;
  failed: number;
  candidates: number;
  accepted: number;
  duplicates: number;
  reviews: number;
  rejected: number;
  reviewItems: number;
  cycles: number;
  rolloverChanges: number;
  rolloverCycles: number;
}

export interface PipelineJobResult {
  asOf: string;
  summary: PipelineJobSummary;
  documents: CrawledDocumentSummary[];
}

export interface PipelineJobOptions {
  db: PipelineDatabase;
  registry: readonly SourceDefinition[];
  extractor: Extractor;
  /** Clock override for deterministic tests. */
  now?: () => Date;
  /** ISO date the rollover treats as today; defaults to the UTC day of `now`. */
  today?: string;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}
