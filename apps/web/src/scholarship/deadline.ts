/**
 * How urgent a deadline is, derived from two `YYYY-MM-DD` values.
 *
 * The database stores a date, not a time, so the difference is counted in UTC
 * days. A missing or malformed date returns null and the card says "unknown"
 * instead of turning an absent deadline into a comfortable one.
 */
import { formatDate } from "../search/labels";

export type DeadlineTone = "neutral" | "warn" | "danger";

export interface DeadlineUrgency {
  readonly label: string;
  readonly tone: DeadlineTone;
  /** Days from today to the deadline; negative once it has passed. */
  readonly days: number;
}

const DAY = 86_400_000;

function utcDay(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10) === value ? parsed : null;
}

/** Whole days between two dates, or null when either is not a real date. */
export function daysUntil(deadline: string | null, today: string): number | null {
  if (deadline === null) return null;
  const target = utcDay(deadline);
  const now = utcDay(today);
  if (target === null || now === null) return null;
  return Math.round((target - now) / DAY);
}

export function deadlineUrgency(deadline: string | null, today: string): DeadlineUrgency | null {
  const days = daysUntil(deadline, today);
  if (days === null || deadline === null) return null;

  if (days < 0) return { label: "Deadline passed", tone: "danger", days };
  if (days === 0) return { label: "Closes today", tone: "danger", days };
  if (days === 1) return { label: "Closes in 1 day", tone: "warn", days };
  if (days <= 7) return { label: `Closes in ${days} days`, tone: "warn", days };
  if (days <= 30) return { label: `Closes in ${days} days`, tone: "neutral", days };
  return { label: `Closes ${formatDate(deadline)}`, tone: "neutral", days };
}
