/**
 * Verification-event persistence.
 *
 * Every candidate gets one event from the verifier, and a failed crawl gets an
 * `unreachable` event so the audit trail records the attempt as well as the
 * outcome. Notes are trimmed to the contract's 2000-character ceiling.
 */
import { verificationEvents } from "@bursary/db";
import { verificationEventSchema, type VerificationEvent } from "@bursary/schema";

import type { PipelineDatabase } from "./types.js";

export interface UnreachableEventInput {
  sourceSlug: string;
  checkedAt: string;
  httpStatus: number | null;
  contentHash?: string | null;
  notes: string | null;
}

export function unreachableEvent(input: UnreachableEventInput): VerificationEvent {
  const status =
    input.httpStatus !== null && input.httpStatus >= 100 && input.httpStatus <= 599
      ? input.httpStatus
      : null;

  return verificationEventSchema.parse({
    source_slug: input.sourceSlug,
    checked_at: input.checkedAt,
    outcome: "unreachable",
    http_status: status,
    content_hash: input.contentHash ?? null,
    confidence: null,
    notes: input.notes === null ? null : input.notes.slice(0, 2000),
    actor: "pipeline",
  });
}

export interface VerificationWrite {
  db: PipelineDatabase;
  event: VerificationEvent;
  sourceId: string | null;
  scholarshipId: string | null;
}

export async function writeVerificationEvent(input: VerificationWrite): Promise<void> {
  const { event } = input;
  await input.db.insert(verificationEvents).values({
    scholarship_id: input.scholarshipId,
    source_id: input.sourceId,
    outcome: event.outcome,
    http_status: event.http_status,
    content_hash: event.content_hash,
    confidence: event.confidence,
    notes: event.notes,
    actor: event.actor,
    checked_at: new Date(event.checked_at),
  });
}
