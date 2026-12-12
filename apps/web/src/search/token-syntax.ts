/**
 * The vocabulary of the palette's token grammar.
 *
 * `tokens.ts` decides what a recognised word does to the filter; this module
 * holds the words themselves: key aliases, enum labels, quoted spans, amount
 * shapes and dates. Keeping the two apart makes both readable and lets the
 * vocabulary be tested without a filter.
 */
import {
  AWARD_TYPES,
  EDUCATION_LEVELS,
  EFFORT_LEVELS,
  FILTER_SORTS,
  RECURRENCES,
  SCHOLARSHIP_STATUSES,
  type AwardType,
  type EducationLevel,
  type EffortLevel,
  type FilterSort,
  type Recurrence,
  type ScholarshipStatus,
} from "@bursary/schema";

import {
  AWARD_TYPE_LABELS,
  EFFORT_LABELS,
  LEVEL_LABELS,
  RECURRENCE_LABELS,
  SORT_LABELS,
  STATUS_LABELS,
} from "./labels";

/** Every spelling of a key that the palette accepts. */
export const KEY_ALIASES: Record<string, string> = {
  level: "level",
  levels: "level",
  country: "country",
  countries: "country",
  study: "country",
  citizen: "citizen",
  citizenship: "citizen",
  nationality: "citizen",
  field: "field",
  discipline: "field",
  subject: "field",
  award: "award",
  type: "award",
  awardtype: "award",
  effort: "effort",
  status: "status",
  repeat: "recurrence",
  recurrence: "recurrence",
  cur: "currency",
  currency: "currency",
  amount: "amount",
  deadline: "deadline",
  before: "deadline",
  by: "deadline",
  unknown: "unknown",
  sort: "sort",
};

/** Short forms that map onto a canonical enum value across the whole grammar. */
const VALUE_ALIASES: Record<string, string> = {
  open: "active",
  open_now: "active",
  master: "pg",
  masters: "pg",
  masters_degree: "pg",
  bachelor: "ug",
  bachelors: "ug",
  doctoral: "phd",
  doctorate: "phd",
  fullride: "full_ride",
};

/** Lowercase, punctuation-free form used for every label comparison. */
export function normalise(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** Matches a raw value against an enum's codes, human labels and aliases. */
export function enumMatcher<T extends string>(
  values: readonly T[],
  labels: Record<T, string>,
): (raw: string) => T | null {
  const lookup = new Map<string, T>();
  for (const value of values) {
    lookup.set(normalise(value), value);
    lookup.set(normalise(labels[value]), value);
  }
  return (raw) => {
    const key = normalise(raw);
    const aliased = VALUE_ALIASES[key];
    return lookup.get(aliased ?? key) ?? null;
  };
}

export const LEVEL = enumMatcher<EducationLevel>(EDUCATION_LEVELS, LEVEL_LABELS);
export const AWARD = enumMatcher<AwardType>(AWARD_TYPES, AWARD_TYPE_LABELS);
export const EFFORT = enumMatcher<EffortLevel>(EFFORT_LEVELS, EFFORT_LABELS);
export const STATUS = enumMatcher<ScholarshipStatus>(SCHOLARSHIP_STATUSES, STATUS_LABELS);
export const RECURRENCE = enumMatcher<Recurrence>(RECURRENCES, RECURRENCE_LABELS);
export const SORT = enumMatcher<FilterSort>(FILTER_SORTS, SORT_LABELS);

export interface TokenSplit {
  readonly tokens: string[];
  readonly unclosed: boolean;
}

/** Splits on whitespace, but keeps a double-quoted span together. */
export function splitTokens(input: string): TokenSplit {
  const tokens: string[] = [];
  let current = "";
  let quoted = false;

  for (const character of input) {
    if (character === '"') {
      quoted = !quoted;
      current += character;
    } else if (!quoted && /\s/.test(character)) {
      if (current) tokens.push(current);
      current = "";
    } else {
      current += character;
    }
  }
  if (current) tokens.push(current);
  return { tokens, unclosed: quoted };
}

/** Removes the quotes around a value, reporting whether the pair is complete. */
export function unquote(raw: string): { value: string; closed: boolean } {
  if (!raw.startsWith('"')) return { value: raw, closed: true };
  if (raw.length < 2 || !raw.endsWith('"')) return { value: raw.slice(1), closed: false };
  return { value: raw.slice(1, -1), closed: true };
}

export type AmountParse = { min: number | null; max: number | null } | { problem: string };

const MAX_AMOUNT = 10_000_000;

/** `>5000`, `<=8,000`, `1000-9000`; anything else is reported, not guessed. */
export function parseAmountRange(raw: string): AmountParse {
  const cleaned = raw.replace(/,/g, "").trim();
  const matches = /^(>=|<=|>|<)?\s*([0-9]+(?:\.[0-9]+)?)(?:\s*-\s*([0-9]+(?:\.[0-9]+)?))?$/.exec(
    cleaned,
  );
  if (!matches) return { problem: "amount needs >N, <N or N-M" };

  const [, operator, first, second] = matches;
  const low = Number(first);
  if (low > MAX_AMOUNT) return { problem: "amount is above the recorded maximum" };
  if (second !== undefined) {
    const high = Number(second);
    if (operator) return { problem: "amount takes either an operator or a range, not both" };
    if (high > MAX_AMOUNT) return { problem: "amount is above the recorded maximum" };
    return low <= high ? { min: low, max: high } : { problem: "amount range starts above it ends" };
  }

  switch (operator) {
    case ">":
    case ">=":
      return { min: low, max: null };
    case "<":
    case "<=":
      return { min: null, max: low };
    default:
      return { problem: "write >5000, <5000 or 1000-9000" };
  }
}

/** `YYYY-MM-DD`, optionally prefixed with `<` or `<=`; impossible dates fail. */
export function parseDate(raw: string): string | null {
  const value = raw.trim().replace(/^<=?/, "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === value ? value : null;
}
