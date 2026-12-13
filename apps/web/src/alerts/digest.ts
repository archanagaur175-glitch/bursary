/**
 * A digest is one saved filter, one period and what matched inside it.
 *
 * The period is chained from the previous digest rather than fixed: a weekly
 * job that missed a week must still mention the awards it missed, and a send on
 * the same day must not repeat them (the table's unique index makes that a
 * database rule, not a convention). An unreadable deadline is reported as
 * "not stated" instead of being dropped or guessed (D012).
 *
 * These functions are pure so the wording, the period arithmetic and the
 * truncation note are unit-tested without a mailbox or a database.
 */
import type { DigestItem } from "@bursary/schema";

import { formatDate } from "../search/labels";

const DAY = 86_400_000;
/** How many awards one digest lists before it points at the filter instead. */
export const DIGEST_ITEM_LIMIT = 20;

function utcDay(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10) === value ? parsed : null;
}

export function isoDay(instant: Date): string {
  return instant.toISOString().slice(0, 10);
}

export interface DigestPeriod {
  readonly start: string;
  readonly end: string;
}

/**
 * The window a digest covers: from the previous period end (or seven days back
 * when there is none) up to today. `null` means there is nothing new to cover —
 * a previous digest already reached today.
 */
export function nextDigestPeriod(lastEnd: string | null, today: string): DigestPeriod | null {
  const end = utcDay(today);
  if (end === null) return null;

  if (lastEnd === null) {
    return { start: isoDay(new Date(end - 7 * DAY)), end: today };
  }

  const previous = utcDay(lastEnd);
  // An unreadable stored period must not resend a week or a month of awards;
  // the row is left alone and the interface asks the applicant to check it.
  if (previous === null) return null;
  if (previous >= end) return null;

  // `start` is the previous period's end and the query is exclusive there, so
  // consecutive digests never list the same award twice.
  return { start: isoDay(new Date(previous)), end: today };
}

export function digestSubject(filterName: string, total: number): string {
  if (total === 0) return `No new matches for "${filterName}"`;
  if (total === 1) return `1 new match for "${filterName}"`;
  return `${total} new matches for "${filterName}"`;
}

export interface DigestTextInput {
  readonly filterName: string;
  readonly filterHref: string;
  readonly unreadableFilter?: boolean;
  readonly items: readonly DigestItem[];
  readonly total: number;
  readonly periodStart: string;
  readonly periodEnd: string;
  readonly filtersHref: string;
}

function listLine(index: number, item: DigestItem, origin: string): string {
  const deadline =
    item.deadline === null ? "Deadline not stated" : `Deadline: ${formatDate(item.deadline)}`;
  return [
    `${index}. ${item.title} — ${item.providerName}`,
    `   ${deadline}`,
    `   ${origin}/s/${item.slug}`,
  ].join("\n");
}

/**
 * The plain-text body. A mail client strips markup unpredictably, so the digest
 * is text with one fact per line; the count is the true total even when the
 * list is truncated.
 */
export function digestText(input: DigestTextInput, origin: string): string {
  const heading =
    input.total === 0
      ? `Nothing new matched your saved filter "${input.filterName}" between ${formatDate(input.periodStart)} and ${formatDate(input.periodEnd)}.`
      : `${input.total} new ${input.total === 1 ? "award matches" : "awards match"} your saved filter "${input.filterName}", added between ${formatDate(input.periodStart)} and ${formatDate(input.periodEnd)}.`;

  const lines: string[] = [heading, ""];

  input.items.forEach((item, index) => {
    lines.push(listLine(index + 1, item, origin), "");
  });

  if (input.total > input.items.length) {
    lines.push(
      `The digest lists the first ${input.items.length} of ${input.total}. Open the filter to see the rest.`,
      "",
    );
  }

  if (input.unreadableFilter) {
    lines.push(
      "This saved filter can no longer be applied, so no new awards could be matched.",
      "",
    );
  }

  lines.push(
    `See the filter: ${input.filterHref}`,
    `Manage your alerts: ${input.filtersHref}`,
    "",
    "You are receiving this because you turned on alerts for a saved filter in Bursary.",
  );

  return lines.join("\n");
}
