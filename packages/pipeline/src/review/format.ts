/**
 * Human-readable output for the review command.
 *
 * The wording states what the row now says and whether the catalogue changed:
 * approving a queued candidate publishes it, while a manual approval, reject or
 * merge only resolves the queue row.
 */
import type { ReviewStatus } from "@bursary/schema";

import type { ReviewDecision } from "./args.js";
import type { ReviewRow } from "./queue.js";

function day(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function payloadLine(payload: Record<string, unknown>): string {
  const text = JSON.stringify(payload);
  return text.length > 160 ? `${text.slice(0, 157)}...` : text;
}

function award(row: ReviewRow): string {
  if (row.scholarshipTitle === null) return "none";
  return row.scholarshipSlug === null
    ? row.scholarshipTitle
    : `${row.scholarshipTitle} (${row.scholarshipSlug})`;
}

export function formatReviewList(
  rows: readonly ReviewRow[],
  status: ReviewStatus | "all",
): string {
  if (rows.length === 0) {
    return status === "all" ? "The review queue is empty." : `No ${status} review items.`;
  }

  const heading =
    status === "all"
      ? `Review queue — all (${rows.length})`
      : `Review queue — ${status} (${rows.length})`;
  const lines: string[] = [heading, ""];

  rows.forEach((row, index) => {
    lines.push(
      `${index + 1}. ${row.reason} · ${row.status} · ${day(row.createdAt)}`,
      `   id: ${row.id}`,
      `   award: ${award(row)}`,
      `   notes: ${row.notes ?? "none"}`,
      `   payload: ${payloadLine(row.payload)}`,
    );
    if (row.resolvedBy !== null) {
      lines.push(
        `   resolved by: ${row.resolvedBy} at ${row.resolvedAt ? day(row.resolvedAt) : "unknown"}`,
      );
    }
    lines.push("");
  });

  return lines.join("\n").trimEnd();
}

const VERB: Record<ReviewDecision, string> = {
  approve: "Approved",
  reject: "Rejected",
  merge: "Marked merged",
};

export function formatResolvedReview(row: ReviewRow, decision: ReviewDecision): string {
  const published = decision === "approve" && row.payload["candidate"] !== undefined;
  if (published) {
    const slug = row.scholarshipSlug === null ? "" : ` as ${row.scholarshipSlug}`;
    return [
      `${VERB[decision]} review item ${row.id} (${row.reason}).`,
      `The queue row now reads ${row.status}; the queued candidate was published to the catalogue${slug}.`,
    ].join("\n");
  }
  return [
    `${VERB[decision]} review item ${row.id} (${row.reason}).`,
    `The queue row now reads ${row.status}; no catalogue row was changed.`,
  ].join("\n");
}
