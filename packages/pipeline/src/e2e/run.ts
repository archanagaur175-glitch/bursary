/**
 * Offline end-to-end chain: extractor -> evidence verifier -> dedupe -> rollover.
 *
 * The chain runs on cached documents, so it proves the wiring without a
 * network call and without writing to Postgres. A candidate that cannot be
 * verified is rejected; a verified candidate that is an identity duplicate is
 * skipped; a near-duplicate goes to the review list; only a genuinely new
 * record is accepted and rolled over.
 */
import {
  queuedCandidateSchema,
  reviewItemSchema,
  type ReviewItem,
  type ScholarshipExtraction,
  type ScholarshipStatus,
  type VerificationEvent,
} from "@bursary/schema";

import { sha256Hex } from "../dedupe/canonical.js";
import { dedupeCandidate, type DedupeIdentity } from "../dedupe/dedupe.js";
import type { Extractor } from "../extract/types.js";
import { uniqueSlug } from "../slug.js";
import { htmlToText } from "../verify/page-text.js";
import { verifyAndScore } from "../verify/scoring.js";
import { rolloverRecord, type CycleDraft } from "../rollover/status.js";

export interface PipelineDocument {
  /** Final URL of the cached document. */
  url: string;
  /** Raw HTML body. */
  body: string;
  /** Fetch date as `YYYY-MM-DD`. */
  fetchedAt: string;
  httpStatus?: number | null;
  contentHash?: string | null;
}

export interface EndToEndInput {
  extractor: Extractor;
  documents: readonly PipelineDocument[];
  sourceSlug: string;
  /** ISO timestamp recorded on each verification event. */
  checkedAt: string;
  /** ISO date the rollover treats as today. */
  today: string;
  /** Records already in the catalogue, used for dedupe. */
  existing?: readonly DedupeIdentity[];
}

export type CandidateOutcome = "accepted" | "duplicate" | "review" | "rejected";

export interface CandidateResult {
  slug: string | null;
  title: string;
  source_url: string;
  outcome: CandidateOutcome;
  status: ScholarshipStatus | null;
  confidence: number;
  removed: string[];
  matched_slug: string | null;
  reason: string | null;
  /** Dedupe similarity for a duplicate or review outcome; null when not comparable. */
  similarity: number | null;
  cycles: CycleDraft[];
  /** Verified record (with its rolled-over status) for an accepted candidate; null otherwise. */
  record: ScholarshipExtraction | null;
  /** Verification event for this candidate, ready to persist. */
  event: VerificationEvent;
}

export interface DocumentResult {
  url: string;
  candidates: number;
  results: CandidateResult[];
}

export interface EndToEndSummary {
  documents: number;
  candidates: number;
  accepted: number;
  duplicates: number;
  reviews: number;
  rejected: number;
  cycles: number;
}

export interface EndToEndResult {
  documents: DocumentResult[];
  reviewItems: ReviewItem[];
  summary: EndToEndSummary;
}

function identityOf(record: ScholarshipExtraction, slug: string): DedupeIdentity {
  return {
    slug,
    title: record.title,
    provider_name: record.provider_name,
    provider_country: record.provider_country,
    source_url: record.source_url,
  };
}

function rejected(
  candidate: ScholarshipExtraction,
  reason: string | null,
  confidence: number,
  event: VerificationEvent,
): CandidateResult {
  return {
    slug: null,
    title: candidate.title,
    source_url: candidate.source_url,
    outcome: "rejected",
    status: null,
    confidence,
    removed: [],
    matched_slug: null,
    reason,
    similarity: null,
    cycles: [],
    record: null,
    event,
  };
}

export async function runEndToEnd(input: EndToEndInput): Promise<EndToEndResult> {
  const taken = new Set((input.existing ?? []).map((entry) => entry.slug));
  const accepted: DedupeIdentity[] = [...(input.existing ?? [])];
  const reviewItems: ReviewItem[] = [];
  const documents: DocumentResult[] = [];
  const summary: EndToEndSummary = {
    documents: input.documents.length,
    candidates: 0,
    accepted: 0,
    duplicates: 0,
    reviews: 0,
    rejected: 0,
    cycles: 0,
  };

  for (const document of input.documents) {
    const pageText = htmlToText(document.body);
    const contentHash = document.contentHash ?? sha256Hex(document.body);
    const candidates = await input.extractor.extract({
      url: document.url,
      body: document.body,
      pageText,
      fetchedAt: document.fetchedAt,
    });

    const results: CandidateResult[] = [];
    summary.candidates += candidates.length;

    for (const candidate of candidates) {
      const report = verifyAndScore({
        extraction: candidate,
        pageText,
        sourceSlug: input.sourceSlug,
        checkedAt: input.checkedAt,
        httpStatus: document.httpStatus ?? 200,
        contentHash,
      });
      const record = report.record;

      if (!report.ok || !record) {
        summary.rejected += 1;
        results.push(rejected(candidate, report.rejectedReason, report.confidence, report.event));
        continue;
      }

      const slug = uniqueSlug(record.title, taken);
      const identity = identityOf(record, slug);
      const dedupe = dedupeCandidate(identity, accepted, { sourceSlug: input.sourceSlug });

      if (dedupe.kind === "duplicate") {
        summary.duplicates += 1;
        results.push({
          slug,
          title: record.title,
          source_url: record.source_url,
          outcome: "duplicate",
          status: null,
          confidence: report.confidence,
          removed: report.removed,
          matched_slug: dedupe.matched?.slug ?? null,
          reason: dedupe.reason,
          similarity: dedupe.similarity,
          cycles: [],
          record: null,
          event: report.event,
        });
        continue;
      }

      if (dedupe.kind === "review") {
        summary.reviews += 1;
        if (dedupe.reviewItem) {
          // Store the verified candidate beside the dedupe fields so approving
          // the queued row can publish it without a second fetch (CR-17).
          reviewItems.push(
            reviewItemSchema.parse({
              ...dedupe.reviewItem,
              payload: {
                ...dedupe.reviewItem.payload,
                candidate: queuedCandidateSchema.parse({
                  record,
                  confidence: report.confidence,
                  content_hash: contentHash,
                  checked_at: input.checkedAt,
                  fetched_at: document.fetchedAt,
                  source_slug: input.sourceSlug,
                }),
              },
            }),
          );
        }
        results.push({
          slug,
          title: record.title,
          source_url: record.source_url,
          outcome: "review",
          status: null,
          confidence: report.confidence,
          removed: report.removed,
          matched_slug: dedupe.matched?.slug ?? null,
          reason: dedupe.reason,
          similarity: dedupe.similarity,
          cycles: [],
          record: null,
          event: report.event,
        });
        continue;
      }

      const rollover = rolloverRecord(record, input.today);
      const status = rollover.status;
      const stored: ScholarshipExtraction = {
        ...record,
        status,
        // The page was fetched this session; stamp that day when the extractor
        // did not state one.
        last_verified_at: record.last_verified_at ?? document.fetchedAt,
      };
      accepted.push(identity);
      taken.add(slug);
      summary.accepted += 1;
      summary.cycles += rollover.cycles.length;

      results.push({
        slug,
        title: record.title,
        source_url: record.source_url,
        outcome: "accepted",
        status,
        confidence: report.confidence,
        removed: report.removed,
        matched_slug: null,
        reason: rollover.reason,
        similarity: null,
        cycles: rollover.cycles,
        record: stored,
        event: report.event,
      });
    }

    documents.push({ url: document.url, candidates: candidates.length, results });
  }

  return { documents, reviewItems, summary };
}

export function formatEndToEndReport(result: EndToEndResult, today: string): string {
  const { summary } = result;
  const lines: string[] = [
    `Offline end-to-end as of ${today}`,
    `Documents: ${summary.documents}  Candidates: ${summary.candidates}`,
    "",
    `  accepted    ${String(summary.accepted).padStart(3)}`,
    `  duplicates  ${String(summary.duplicates).padStart(3)}`,
    `  review      ${String(summary.reviews).padStart(3)}`,
    `  rejected    ${String(summary.rejected).padStart(3)}`,
    "",
    `Cycles drafted: ${summary.cycles}`,
  ];

  const rows = result.documents.flatMap((document) => document.results);
  if (rows.length > 0) {
    lines.push("", "Candidates:");
    for (const row of rows) {
      const slug = row.slug ?? "(no slug)";
      const status = row.status ? ` ${row.status}` : "";
      const match = row.matched_slug ? ` ~ ${row.matched_slug}` : "";
      const confidence = row.confidence.toFixed(3);
      lines.push(`  ${row.outcome.padEnd(10)} ${slug}${status}${match}  (${confidence})`);
      if (row.reason) lines.push(`             ${row.reason}`);
    }
  }

  if (result.reviewItems.length > 0) {
    lines.push("", `Review queue: ${result.reviewItems.length}`);
    for (const item of result.reviewItems) {
      lines.push(`  ${item.scholarship_slug ?? "(no slug)"} — ${item.notes ?? item.reason}`);
    }
  }

  return lines.join("\n");
}
