/**
 * An application's stated deadline as a calendar file (RFC 5545).
 *
 * The export has one job: hand the dates the applicant is working towards to
 * whatever calendar they already read. It therefore repeats the deadline stored
 * with the application, never the catalogue's current one (D041), and skips an
 * application whose deadline is silent instead of inventing a date (D012).
 *
 * The builder is pure: the clock is passed in, lines are folded by octet rather
 * than character, and every value is escaped before it reaches a property.
 */
const DAY = 86_400_000;
/** RFC 5545 says a content line is at most 75 octets, excluding CRLF. */
const FOLD_OCTETS = 75;

export interface CalendarReminder {
  /** The reminder row, used to keep a stable identity across exports. */
  readonly id: string;
  /** The instant the reminder fires, as an ISO timestamp. */
  readonly sendAt: string;
}

export interface CalendarEntry {
  readonly id: string;
  readonly title: string;
  /** `YYYY-MM-DD`, the date the provider stated when the award was saved. */
  readonly deadline: string;
  readonly stageLabel: string;
  readonly slug: string;
  readonly reminders?: readonly CalendarReminder[];
}

export interface CalendarInput {
  readonly entries: readonly CalendarEntry[];
  readonly now: Date;
  readonly origin: string;
}

function utcDay(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString().slice(0, 10) === value ? parsed : null;
}

function isoDay(instant: Date): string {
  return instant.toISOString().slice(0, 10);
}

function dateBasic(day: string): string {
  return day.replace(/-/g, "");
}

/** `2026-12-13T09:00:00.000Z` becomes `20261213T090000Z`. */
function utcStamp(instant: Date): string {
  return instant.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function triggerStamp(value: string): string | null {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return utcStamp(parsed);
}

/** Commas, semicolons, backslashes and newlines are structural in iCalendar. */
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/**
 * Folds one content line at 75 octets. Counting bytes, not characters, matters
 * because a folded line may not split a multi-byte character. A continuation
 * begins with one space, which is part of its own 75-octet budget.
 */
export function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const chunks: string[] = [];
  let current = "";
  let size = 0;

  for (const char of line) {
    const width = encoder.encode(char).length;
    if (size + width > FOLD_OCTETS) {
      chunks.push(current);
      current = ` ${char}`;
      size = 1 + width;
    } else {
      current += char;
      size += width;
    }
  }

  chunks.push(current);
  return chunks.join("\r\n");
}

/**
 * The whole calendar. An all-day event uses `DTSTART;VALUE=DATE` and an
 * exclusive `DTEND` on the following day, so the deadline stays the day the
 * provider stated even in a calendar with a non-UTC time zone. A scheduled
 * reminder becomes a display alarm at its absolute instant.
 */
export function buildCalendar(input: CalendarInput): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bursary//Deadlines//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Bursary deadlines",
  ];

  const stamp = utcStamp(input.now);

  for (const entry of input.entries) {
    const start = utcDay(entry.deadline);
    if (start === null) continue;

    lines.push(
      "BEGIN:VEVENT",
      `UID:${entry.id}@bursary`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dateBasic(entry.deadline)}`,
      `DTEND;VALUE=DATE:${dateBasic(isoDay(new Date(start + DAY)))}`,
      `SUMMARY:${escapeText(`Apply: ${entry.title}`)}`,
      `DESCRIPTION:${escapeText(
        `Stage: ${entry.stageLabel}\nAward: ${input.origin}/s/${entry.slug}\nTracker: ${input.origin}/tracker`,
      )}`,
      `URL:${input.origin}/s/${entry.slug}`,
      "TRANSP:TRANSPARENT",
    );

    for (const reminder of entry.reminders ?? []) {
      const trigger = triggerStamp(reminder.sendAt);
      if (trigger === null) continue;
      lines.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${escapeText(`Reminder: ${entry.title}`)}`,
        `TRIGGER;VALUE=DATE-TIME:${trigger}`,
        "END:VALARM",
      );
    }

    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");

  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}
