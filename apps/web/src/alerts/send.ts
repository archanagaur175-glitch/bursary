/**
 * Writes and delivers one digest.
 *
 * The row and the message are one event: the row is created first so the
 * unique index on (filter, period start, period end) makes a second send for
 * the same day impossible, and it is deleted again if the transport refuses, so
 * a failure is retryable rather than a silently consumed period. Nothing is
 * marked sent until the transport accepted the message.
 */
import { and, eq } from "drizzle-orm";

import { alertDigests } from "@bursary/db";
import { digestPayloadSchema, type SavedFilter, type ScholarshipFilter } from "@bursary/schema";

import type { Mailer } from "../mail/mailer";
import { serializeFilter } from "../search/url";

import { digestSubject, digestText, type DigestPeriod } from "./digest";
import { loadDigestCandidates, type DigestDatabase } from "./query";

export interface SendDigestParams {
  readonly db: DigestDatabase;
  readonly userId: string;
  readonly recipient: string;
  readonly filter: SavedFilter;
  readonly period: DigestPeriod;
  readonly mailer: Mailer;
  readonly origin: string;
}

export type SendDigestResult =
  | { readonly ok: true; readonly status: "sent"; readonly total: number }
  | { readonly ok: true; readonly status: "already" };

function filterHref(filter: ScholarshipFilter, origin: string): string {
  const query = serializeFilter(filter);
  return query ? `${origin}/?${query}` : `${origin}/`;
}

export async function sendDigest(params: SendDigestParams): Promise<SendDigestResult> {
  const { db, userId, recipient, filter, period, mailer, origin } = params;

  const existing = await db
    .select({ id: alertDigests.id })
    .from(alertDigests)
    .where(
      and(
        eq(alertDigests.saved_filter_id, filter.id),
        eq(alertDigests.period_start, period.start),
        eq(alertDigests.period_end, period.end),
      ),
    )
    .limit(1);

  if (existing.length > 0) return { ok: true, status: "already" };

  // A filter written against an older contract is unreadable, not empty: say so
  // rather than claiming nothing matched.
  const unreadable = filter.query === null;
  const candidates =
    filter.query === null
      ? { items: [], total: 0 }
      : await loadDigestCandidates(db, filter.query, period);

  const payload = digestPayloadSchema.parse({
    filterName: filter.name,
    periodStart: period.start,
    periodEnd: period.end,
    items: candidates.items,
    total: candidates.total,
  });

  const inserted = await db
    .insert(alertDigests)
    .values({
      user_id: userId,
      saved_filter_id: filter.id,
      period_start: period.start,
      period_end: period.end,
      status: "pending",
      payload,
    })
    .onConflictDoNothing()
    .returning({ id: alertDigests.id });

  const row = inserted[0];
  // A concurrent sender won the unique index; that message covers this period.
  if (!row) return { ok: true, status: "already" };

  const text = digestText(
    {
      filterName: filter.name,
      filterHref: filter.query ? filterHref(filter.query, origin) : `${origin}/filters`,
      unreadableFilter: unreadable,
      items: candidates.items,
      total: candidates.total,
      periodStart: period.start,
      periodEnd: period.end,
      filtersHref: `${origin}/filters`,
    },
    origin,
  );

  try {
    await mailer.send({
      to: recipient,
      subject: digestSubject(filter.name, candidates.total),
      text,
    });
  } catch (error) {
    // Release the period so a retry can deliver it.
    await db.delete(alertDigests).where(eq(alertDigests.id, row.id));
    throw error;
  }

  await db
    .update(alertDigests)
    .set({ status: "sent", sent_at: new Date() })
    .where(eq(alertDigests.id, row.id));

  return { ok: true, status: "sent", total: candidates.total };
}
