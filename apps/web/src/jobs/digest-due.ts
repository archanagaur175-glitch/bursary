/**
 * When the daily job should send a saved filter's digest.
 *
 * The cron runs every day, but a digest is weekly: it is due when the filter
 * has never sent one or when the last sent period ended at least seven days
 * before today. An unreadable stored date is not due — never resend on a guess.
 */
const DAY = 86_400_000;

function utcDay(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = Date.parse(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10) === value ? parsed : null;
}

export function digestDue(lastPeriodEnd: string | null, today: string, frequency: string): boolean {
  if (frequency !== "weekly") return false;

  const end = utcDay(today);
  if (end === null) return false;
  if (lastPeriodEnd === null) return true;

  const previous = utcDay(lastPeriodEnd);
  if (previous === null) return false;

  return (end - previous) / DAY >= 7;
}
