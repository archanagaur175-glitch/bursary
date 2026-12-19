/**
 * Date normaliser.
 *
 * Returns `YYYY-MM-DD` or null. Day-first is the default for ambiguous numeric
 * forms (`03/04/2027` is 3 April); a first component above 12 is read as the
 * day and a second component above 12 as the month, so `15/01/2027` and
 * `01/15/2027` both resolve. Callers in month-first locales can pass
 * `{ dayFirst: false }` for numeric dates. Impossible dates such as 30 February
 * return null.
 */
export interface DateNormalizeOptions {
  /** Interpret ambiguous numeric dates as month/day/year instead of day/month/year. */
  dayFirst?: boolean;
}
const MONTHS: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const WEEKDAYS =
  "(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)";

function format(year: number, month: number, day: number): string | null {
  if (year < 1900 || year > 2200) return null;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  const pad = (value: number): string => String(value).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}`;
}

function clean(raw: string): string {
  return raw
    .replace(/\s+/g, " ")
    .replace(new RegExp(`^(?:${WEEKDAYS})\\s*,?\\s+`, "i"), "")
    .replace(/[.,;]+$/, "")
    .trim();
}

export function normalizeDate(
  raw: string | null | undefined,
  options: DateNormalizeOptions = {},
): string | null {
  if (!raw) return null;
  const text = clean(raw);
  if (text.length === 0) return null;

  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (iso) {
    return format(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  const yearFirst = /^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/.exec(text);
  if (yearFirst) {
    return format(Number(yearFirst[1]), Number(yearFirst[2]), Number(yearFirst[3]));
  }

  const dayMonthYear = /^(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]+)\.?\s*,?\s+(\d{4})$/i.exec(
    text,
  );
  if (dayMonthYear) {
    const month = MONTHS[(dayMonthYear[2] ?? "").toLowerCase()];
    return month ? format(Number(dayMonthYear[3]), month, Number(dayMonthYear[1])) : null;
  }

  const monthDayYear = /^([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?\s*,?\s+(\d{4})$/i.exec(text);
  if (monthDayYear) {
    const month = MONTHS[(monthDayYear[1] ?? "").toLowerCase()];
    return month ? format(Number(monthDayYear[3]), month, Number(monthDayYear[2])) : null;
  }

  const numeric = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(text);
  if (numeric) {
    const first = Number(numeric[1]);
    const second = Number(numeric[2]);
    const year = Number(numeric[3]);
    if (first > 12) return format(year, second, first);
    if (second > 12) return format(year, first, second);
    return options.dayFirst === false ? format(year, first, second) : format(year, second, first);
  }

  return null;
}
