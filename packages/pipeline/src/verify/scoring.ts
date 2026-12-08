/**
 * Confidence scoring and verification events.
 *
 * The score is deliberately coarse and explainable: 60% of it is how many
 * required claims the page actually proved, 40% is the extractor's own
 * confidence. A rejected candidate scores zero. The result drives review
 * routing and badges, never ranking.
 */
import {
  confidenceBand,
  requiredSeedEvidenceKeys,
  scholarshipExtractionSchema,
  verificationEventSchema,
  type ScholarshipExtraction,
  type VerificationEvent,
} from "@bursary/schema";

import { verifyExtraction } from "./evidence.js";

export type VerificationOutcome = "verified" | "extracted" | "rejected";

export interface VerifyAndScoreInput {
  /** Candidate extraction, parsed or JSON-shaped. */
  extraction: unknown;
  /** Visible text of the fetched page. */
  pageText: string;
  /** Registry slug of the source. */
  sourceSlug: string;
  /** ISO timestamp of the check. */
  checkedAt: string;
  httpStatus?: number | null;
  contentHash?: string | null;
}

export interface VerificationReport {
  ok: boolean;
  record: ScholarshipExtraction | null;
  removed: string[];
  rejectedReason: string | null;
  outcome: VerificationOutcome;
  confidence: number;
  band: "low" | "medium" | "high";
  event: VerificationEvent;
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function verifyAndScore(input: VerifyAndScoreInput): VerificationReport {
  const original = scholarshipExtractionSchema.safeParse(input.extraction);
  const result = verifyExtraction(input.extraction, input.pageText);

  let confidence = 0;
  let outcome: VerificationOutcome = "rejected";

  if (result.ok && result.value) {
    const keys = original.success
      ? requiredSeedEvidenceKeys(original.data as unknown as Record<string, unknown>)
      : [];
    const failed = keys.filter((key) => result.removed.includes(key)).length;
    const coverage = keys.length === 0 ? 0 : (keys.length - failed) / keys.length;
    const extractorConfidence = original.success ? original.data.confidence : 0;
    confidence = round(0.6 * coverage + 0.4 * extractorConfidence);
    outcome = result.removed.length === 0 ? "verified" : "extracted";
  }

  const record = result.value ? { ...result.value, confidence } : null;

  const notes = result.ok
    ? result.removed.length > 0
      ? `${result.removed.length} claim(s) nulled: ${result.removed.join(", ")}`
      : null
    : result.rejectedReason;

  const event = verificationEventSchema.parse({
    source_slug: input.sourceSlug,
    checked_at: input.checkedAt,
    outcome,
    http_status: input.httpStatus ?? null,
    content_hash: input.contentHash ?? null,
    confidence,
    notes,
    actor: "pipeline",
  });

  return {
    ok: result.ok,
    record,
    removed: result.removed,
    rejectedReason: result.rejectedReason,
    outcome,
    confidence,
    band: confidenceBand(confidence),
    event,
  };
}

export function formatVerificationReport(report: VerificationReport): string {
  const lines: string[] = [
    `Outcome:    ${report.outcome}`,
    `Confidence: ${report.confidence.toFixed(3)} (${report.band})`,
  ];
  lines.push(
    `Removed:    ${report.removed.length === 0 ? "none" : report.removed.join(", ")}`,
  );
  if (report.rejectedReason) lines.push(`Reason:     ${report.rejectedReason}`);
  if (report.event.notes) lines.push(`Notes:      ${report.event.notes}`);
  return lines.join("\n");
}
