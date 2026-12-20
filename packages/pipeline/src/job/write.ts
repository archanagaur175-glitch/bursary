/**
 * Catalogue and review-queue writes for the scheduled job.
 *
 * A scholarship is written whole: the row, its eligibility block, its verbatim
 * evidence and the cycles the rollover drafted. A review item is a lead for the
 * operator, never a published award, and a pending item with the same candidate
 * URL is not queued twice by two consecutive cron runs.
 */
import { and, eq, sql } from "drizzle-orm";

import {
  catalogueMerges,
  reviewQueue,
  scholarshipCycles,
  scholarshipEligibility,
  scholarshipEvidence,
  scholarships,
} from "@bursary/db";
import type { ReviewItem, ScholarshipExtraction } from "@bursary/schema";

import { canonicalUrl, fingerprintOf, sha256Hex } from "../dedupe/canonical.js";
import type { CycleDraft } from "../rollover/status.js";
import type { PipelineDatabase } from "./types.js";

export interface AcceptedWrite {
  db: PipelineDatabase;
  sourceId: string | null;
  slug: string;
  record: ScholarshipExtraction;
  confidence: number;
  cycles: readonly CycleDraft[];
  checkedAt: Date;
  contentHash: string | null;
}

export interface AcceptedWriteResult {
  id: string;
  cycles: number;
}

export async function writeAcceptedScholarship(input: AcceptedWrite): Promise<AcceptedWriteResult> {
  const { db, sourceId, slug, record, confidence, cycles, checkedAt, contentHash } = input;
  const canonical = canonicalUrl(record.source_url) ?? record.source_url;

  const values = {
    slug,
    title: record.title,
    summary: record.summary,
    provider_name: record.provider_name,
    provider_country: record.provider_country,
    provider_url: record.provider_url,
    provider_institution_id: null,
    source_id: sourceId,
    source_url: record.source_url,
    apply_url: record.apply_url,
    award_type: record.award_type,
    amount_min: record.amount_min === null ? null : Math.round(record.amount_min),
    amount_max: record.amount_max === null ? null : Math.round(record.amount_max),
    currency: record.currency,
    value_text: record.value_text,
    awards_count: record.awards_count,
    effort: record.effort,
    effort_hours_est: record.effort_hours_est,
    status: record.status,
    recurrence: record.recurrence,
    next_deadline: record.next_deadline,
    deadline_checked_at: checkedAt,
    confidence,
    last_verified_at: record.last_verified_at,
    canonical_url: canonical,
    canonical_hash: sha256Hex(canonical),
    fingerprint: fingerprintOf(record),
    updated_at: checkedAt,
  };

  const [row] = await db.insert(scholarships).values(values).returning({ id: scholarships.id });
  if (!row) throw new Error(`Scholarship insert returned no row for ${slug}`);

  await db.insert(scholarshipEligibility).values({
    scholarship_id: row.id,
    ...record.eligibility,
  });

  const evidenceRows = Object.entries(record.evidence).map(([fieldPath, snippet]) => ({
    scholarship_id: row.id,
    field_path: fieldPath,
    snippet,
    source_url: record.source_url,
    content_hash: contentHash,
    captured_at: checkedAt,
  }));

  if (evidenceRows.length > 0) {
    await db.insert(scholarshipEvidence).values(evidenceRows);
  }

  let insertedCycles = 0;
  if (cycles.length > 0) {
    const inserted = await db
      .insert(scholarshipCycles)
      .values(
        cycles.map((cycle) => ({
          scholarship_id: row.id,
          cycle_label: cycle.cycle_label,
          opens_at: cycle.opens_at,
          deadline_at: cycle.deadline_at,
          status: cycle.status,
          projected: cycle.projected,
          source_url: cycle.source_url,
        })),
      )
      .onConflictDoNothing()
      .returning({ id: scholarshipCycles.id });
    insertedCycles = inserted.length;
  }

  return { id: row.id, cycles: insertedCycles };
}

export interface ReviewWrite {
  db: PipelineDatabase;
  item: ReviewItem;
  sourceId: string | null;
  scholarshipId: string | null;
}

export interface ReviewWriteResult {
  inserted: boolean;
  id: string | null;
}

export async function writeReviewItem(input: ReviewWrite): Promise<ReviewWriteResult> {
  const candidateUrl =
    typeof input.item.payload["candidate_url"] === "string"
      ? input.item.payload["candidate_url"]
      : null;

  if (candidateUrl !== null) {
    const pending = await input.db
      .select({ id: reviewQueue.id })
      .from(reviewQueue)
      .where(
        and(
          eq(reviewQueue.status, "pending"),
          eq(reviewQueue.reason, input.item.reason),
          input.sourceId === null ? undefined : eq(reviewQueue.source_id, input.sourceId),
          sql`${reviewQueue.payload}->>'candidate_url' = ${candidateUrl}`,
        ),
      )
      .limit(1);

    const existing = pending[0];
    if (existing) return { inserted: false, id: existing.id };
  }

  const [row] = await input.db
    .insert(reviewQueue)
    .values({
      scholarship_id: input.scholarshipId,
      source_id: input.sourceId,
      reason: input.item.reason,
      status: "pending",
      notes: input.item.notes,
      payload: input.item.payload,
    })
    .returning({ id: reviewQueue.id });

  return { inserted: row !== undefined, id: row?.id ?? null };
}

export const CATALOGUE_MERGE_REASONS = ["canonical_url", "fingerprint", "trigram"] as const;
export type CatalogueMergeReason = (typeof CATALOGUE_MERGE_REASONS)[number];

export interface CatalogueMergeWrite {
  db: PipelineDatabase;
  /** The published scholarship the candidate was merged into. */
  scholarshipId: string;
  sourceId: string;
  candidateUrl: string;
  candidateTitle: string;
  matchedUrl: string | null;
  reason: CatalogueMergeReason;
  similarity: number | null;
  mergedAt: Date;
}

export interface CatalogueMergeResult {
  inserted: boolean;
  id: string | null;
}

/**
 * Record an automatic identity merge (CR-17 option B).
 *
 * The unique (scholarship_id, candidate_url) index keeps a repeated crawl of
 * the same duplicate from adding a second audit row.
 */
export async function writeCatalogueMerge(
  input: CatalogueMergeWrite,
): Promise<CatalogueMergeResult> {
  const [row] = await input.db
    .insert(catalogueMerges)
    .values({
      scholarship_id: input.scholarshipId,
      source_id: input.sourceId,
      candidate_url: input.candidateUrl,
      candidate_title: input.candidateTitle,
      matched_url: input.matchedUrl,
      reason: input.reason,
      similarity: input.similarity,
      merged_at: input.mergedAt,
    })
    .onConflictDoNothing()
    .returning({ id: catalogueMerges.id });

  return { inserted: row !== undefined, id: row?.id ?? null };
}
