/**
 * The admin review queue's database boundary.
 *
 * The queue is written by the sourcing pipeline (Phase 4's scheduled job); this
 * module is the operator side: read the pending rows and record one decision.
 * A decision changes only the queue row — approving, rejecting or marking a
 * duplicate does not rewrite a scholarship, because the candidate payload's
 * meaning belongs to the pipeline that produced it, not to this command.
 *
 * Only a `pending` row can be resolved. A repeat call therefore returns null
 * rather than silently overwriting who decided what and when.
 */
import { and, asc, desc, eq } from "drizzle-orm";

import type { createDatabase } from "@bursary/db";
import { reviewQueue, scholarships } from "@bursary/db";
import type { ReviewReason, ReviewStatus } from "@bursary/schema";

import type { ReviewDecision } from "./args.js";

export type ReviewDatabase = ReturnType<typeof createDatabase>["db"];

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
 */
export async function resolveReviewItem(
  db: ReviewDatabase,
  options: ResolveReviewOptions,
): Promise<ReviewRow | null> {
  const updated = await db
    .update(reviewQueue)
    .set({
      status: DECISION_STATUS[options.decision],
      resolved_by: options.actor,
      resolved_at: options.now,
      ...(options.notes === null ? {} : { notes: options.notes }),
    })
    .where(and(eq(reviewQueue.id, options.id), eq(reviewQueue.status, "pending")))
    .returning({ id: reviewQueue.id });

  if (updated.length === 0) return null;
  return loadReviewItem(db, options.id);
}
