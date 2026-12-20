/**
 * The admin review queue's database boundary.
 *
 * The queue is written by the sourcing pipeline (Phase 4's scheduled job); this
 * module is the operator side: read the pending rows and record one decision.
 *
 * Under CR-17 option B a row may carry a verified candidate in its payload.
 * Approving such a row publishes that candidate to the catalogue in the same
 * transaction that records the decision; approving a manual row without a
 * candidate still only resolves the queue row. Rejecting or marking a duplicate
 * never writes a scholarship.
 *
 * Only a `pending` row can be resolved. A repeat call therefore returns null
 * rather than silently overwriting who decided what and when.
 */
import { and, asc, desc, eq } from "drizzle-orm";

import type { createDatabase } from "@bursary/db";
import { reviewQueue, scholarships, sources } from "@bursary/db";
import {
  queuedCandidateSchema,
  type ReviewReason,
  type ReviewStatus,
  type ScholarshipExtraction,
} from "@bursary/schema";

import { canonicalUrl } from "../dedupe/canonical.js";
import { writeAcceptedScholarship } from "../job/write.js";
import { rolloverRecord } from "../rollover/status.js";
import { uniqueSlug } from "../slug.js";
import type { ReviewDecision } from "./args.js";

export type ReviewDatabase = ReturnType<typeof createDatabase>["db"];

/**
 * A refusal the operator can act on: the row stays pending. Its message is
 * safe to print and names no credential or raw payload.
 */
export class ReviewPublishError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReviewPublishError";
  }
}

export interface ReviewRow {
  readonly id: string;
  readonly reason: ReviewReason;
  readonly status: ReviewStatus;
  readonly scholarshipSlug: string | null;
  readonly scholarshipTitle: string | null;
  readonly sourceId: string | null;
  readonly notes: string | null;
  readonly payload: Record<string, unknown>;
  readonly resolvedBy: string | null;
  readonly resolvedAt: Date | null;
  readonly createdAt: Date;
}

export interface ListReviewOptions {
  readonly status: ReviewStatus | "all";
  readonly reason: ReviewReason | null;
  readonly limit: number;
}

export interface ResolveReviewOptions {
  readonly id: string;
  readonly decision: ReviewDecision;
  readonly notes: string | null;
  readonly actor: string;
  readonly now: Date;
}

/** The wording the CLI offers maps to the statuses the table stores. */
export const DECISION_STATUS: Record<ReviewDecision, ReviewStatus> = {
  approve: "approved",
  reject: "rejected",
  merge: "merged",
};

const selection = {
  id: reviewQueue.id,
  reason: reviewQueue.reason,
  status: reviewQueue.status,
  scholarshipSlug: scholarships.slug,
  scholarshipTitle: scholarships.title,
  sourceId: reviewQueue.source_id,
  notes: reviewQueue.notes,
  payload: reviewQueue.payload,
  resolvedBy: reviewQueue.resolved_by,
  resolvedAt: reviewQueue.resolved_at,
  createdAt: reviewQueue.created_at,
};

interface SelectedRow {
  readonly id: string;
  readonly reason: ReviewReason;
  readonly status: ReviewStatus;
  readonly scholarshipSlug: string | null;
  readonly scholarshipTitle: string | null;
  readonly sourceId: string | null;
  readonly notes: string | null;
  readonly payload: Record<string, unknown>;
  readonly resolvedBy: string | null;
  readonly resolvedAt: Date | null;
  readonly createdAt: Date;
}

function toRow(row: SelectedRow): ReviewRow {
  return { ...row };
}

/** A shape JSON can carry without losing the decision time. */
export function serializeReviewRow(row: ReviewRow): Record<string, unknown> {
  return {
    ...row,
    resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

/** Newest first; `all` is a display choice, not a stored status. */
export async function listReviewItems(
  db: ReviewDatabase,
  options: ListReviewOptions,
): Promise<ReviewRow[]> {
  const rows = await db
    .select(selection)
    .from(reviewQueue)
    .leftJoin(scholarships, eq(scholarships.id, reviewQueue.scholarship_id))
    .where(
      and(
        options.status === "all" ? undefined : eq(reviewQueue.status, options.status),
        options.reason === null ? undefined : eq(reviewQueue.reason, options.reason),
      ),
    )
    .orderBy(desc(reviewQueue.created_at), asc(reviewQueue.id))
    .limit(options.limit);

  return rows.map(toRow);
}

async function loadReviewItem(db: ReviewDatabase, id: string): Promise<ReviewRow | null> {
  const rows = await db
    .select(selection)
    .from(reviewQueue)
    .leftJoin(scholarships, eq(scholarships.id, reviewQueue.scholarship_id))
    .where(eq(reviewQueue.id, id))
    .limit(1);

  const row = rows[0];
  return row ? toRow(row) : null;
}

/**
 * Resolves one pending row. `null` means the id is unknown or no longer
 * pending; the two are the same answer, so a caller cannot probe the queue.
 * Approving a row that carries a queued candidate publishes it; an existing
 * canonical URL or an unreadable payload throws `ReviewPublishError` and
 * leaves the row pending.
 */
export async function resolveReviewItem(
  db: ReviewDatabase,
  options: ResolveReviewOptions,
): Promise<ReviewRow | null> {
  const updatedId = await db.transaction(async (tx) => {
    const locked = await tx
      .select({ id: reviewQueue.id, status: reviewQueue.status, payload: reviewQueue.payload })
      .from(reviewQueue)
      .where(eq(reviewQueue.id, options.id))
      .for("update")
      .limit(1);

    const current = locked[0];
    if (!current || current.status !== "pending") return null;

    let publishedId: string | null = null;
    const rawCandidate = current.payload["candidate"];

    if (options.decision === "approve" && rawCandidate !== undefined) {
      const parsed = queuedCandidateSchema.safeParse(rawCandidate);
      if (!parsed.success) {
        throw new ReviewPublishError(
          "This review item carries an unreadable candidate payload; it stays pending.",
        );
      }
      const candidate = parsed.data;
      const record = candidate.record;
      const canonical = canonicalUrl(record.source_url) ?? record.source_url;
      const duplicate = await tx
        .select({ slug: scholarships.slug })
        .from(scholarships)
        .where(eq(scholarships.canonical_url, canonical))
        .limit(1);
      const already = duplicate[0];
      if (already) {
        throw new ReviewPublishError(
          `The candidate URL is already published as ${already.slug}; the review item stays pending.`,
        );
      }

      const slugRows = await tx.select({ slug: scholarships.slug }).from(scholarships);
      const slug = uniqueSlug(
        record.title,
        new Set(slugRows.map((entry) => entry.slug)),
      );
      const sourceRows = await tx
        .select({ id: sources.id })
        .from(sources)
        .where(eq(sources.slug, candidate.source_slug))
        .limit(1);
      const today = options.now.toISOString().slice(0, 10);
      const rollover = rolloverRecord(record, today);
      const stored: ScholarshipExtraction = {
        ...record,
        status: rollover.status,
        last_verified_at: record.last_verified_at ?? candidate.fetched_at,
      };
      const written = await writeAcceptedScholarship({
        db: tx as unknown as ReviewDatabase,
        sourceId: sourceRows[0]?.id ?? null,
        slug,
        record: stored,
        confidence: candidate.confidence,
        cycles: rollover.cycles,
        checkedAt: new Date(candidate.checked_at),
        contentHash: candidate.content_hash,
      });
      publishedId = written.id;
    }

    const updated = await tx
      .update(reviewQueue)
      .set({
        status: DECISION_STATUS[options.decision],
        resolved_by: options.actor,
        resolved_at: options.now,
        ...(options.notes === null ? {} : { notes: options.notes }),
        ...(publishedId === null ? {} : { scholarship_id: publishedId }),
      })
      .where(and(eq(reviewQueue.id, options.id), eq(reviewQueue.status, "pending")))
      .returning({ id: reviewQueue.id });

    return updated.length === 0 ? null : options.id;
  });

  if (updatedId === null) return null;
  return loadReviewItem(db, updatedId);
}
