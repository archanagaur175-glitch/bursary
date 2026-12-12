/**
 * When a lead-time reminder should fire, derived from the saved deadline.
 *
 * The tracker stores a date, not a time, and a scholarship usually closes at
 * the end of its stated day; 09:00 UTC is a deliberate, explainable hour rather
 * than midnight, when a "7 days before" reminder would arrive seven days and
 * a few minutes early. A missing or malformed deadline returns null — a
 * reminder with nothing to count down to is refused, not given a guessed date.
 */
const DAY = 86_400_000;
const HOUR = 3_600_000;

/** The hour of day, in UTC, a reminder is due. */
export const REMINDER_HOUR_UTC = 9;

function utcDay(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10) === value ? parsed : null;
}

/** The instant a reminder fires, or null when the deadline is not a real date. */
export function reminderSendAt(deadline: string | null, daysBefore: number): string | null {
  if (deadline === null) return null;
  if (!Number.isInteger(daysBefore) || daysBefore <= 0) return null;

  const day = utcDay(deadline);
  if (day === null) return null;

  return new Date(day - daysBefore * DAY + REMINDER_HOUR_UTC * HOUR).toISOString();
}

/** "7 days before", "1 day before" — the words the control offers. */
export function reminderLeadLabel(daysBefore: number): string {
  return daysBefore === 1 ? "1 day before" : `${daysBefore} days before`;
}
