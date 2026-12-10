/**
 * The command palette's token grammar.
 *
 * One line, one filter. Tokens overlay the filter the page already has, so the
 * palette edits rather than replaces; free words replace the search text. Every
 * value is checked against the same enums the schema uses, and a token that
 * cannot be honoured is reported and skipped instead of being guessed at.
 *
 *   level:pg,phd  country:DE,NL  citizen:IN  field:"computer science"
 *   award:full_ride  effort:no_essay  status:open  repeat:annual
 *   cur:EUR  amount:>5000  amount:1000-9000  deadline:<2027-06-30
 *   unknown:no  sort:amount  + any free text
 */
import type { ScholarshipFilter } from "@bursary/schema";

import {
  AWARD_TYPE_LABELS,
  countryName,
  EFFORT_LABELS,
  formatAmountRange,
  formatDate,
  LEVEL_LABELS,
  RECURRENCE_LABELS,
  SORT_LABELS,
  STATUS_LABELS,
} from "./labels";
import {
  AWARD,
  EFFORT,
  KEY_ALIASES,
  LEVEL,
  parseAmountRange,
  parseDate,
  RECURRENCE,
  SORT,
  splitTokens,
  STATUS,
  unquote,
} from "./token-syntax";
import { patchFilter } from "./url";

export interface TokenProblem {
  readonly token: string;
  readonly message: string;
}

export interface RecognisedToken {
  /** The exact text that was typed. */
  readonly token: string;
  /** The canonical key, shown before the value. */
  readonly key: string;
  readonly label: string;
}

export interface TokenParse {
  readonly filter: ScholarshipFilter;
  readonly recognised: readonly RecognisedToken[];
  readonly problems: readonly TokenProblem[];
}

type ListField =
  | "levels"
  | "studyCountries"
  | "disciplines"
  | "institutions"
  | "awardTypes"
  | "effort"
  | "status"
  | "recurrence";

/** Overlays list values on whatever the current filter already holds. */
function mergeList(
  changes: Partial<ScholarshipFilter>,
  base: ScholarshipFilter,
  field: ListField,
  values: readonly string[],
): void {
  const current = (changes[field] ?? base[field]) as readonly string[];
  const merged = [...new Set([...current, ...values])].slice(0, 50);
  (changes as unknown as Record<string, unknown>)[field] = merged;
}

const ENUM_TOKENS = {
  award: { field: "awardTypes", match: AWARD, labels: AWARD_TYPE_LABELS },
  effort: { field: "effort", match: EFFORT, labels: EFFORT_LABELS },
  status: { field: "status", match: STATUS, labels: STATUS_LABELS },
  recurrence: { field: "recurrence", match: RECURRENCE, labels: RECURRENCE_LABELS },
} as const;

export function parseTokens(base: ScholarshipFilter, input: string): TokenParse {
  const recognised: RecognisedToken[] = [];
  const problems: TokenProblem[] = [];
  const changes: Partial<ScholarshipFilter> = {};
  const free: string[] = [];

  const { tokens, unclosed } = splitTokens(input.trim());
  if (unclosed) {
    problems.push({ token: input.trim(), message: "A quote is never closed" });
  }

  // Pass one: currency, so an amount token can rely on it whatever the order.
  let currency = base.currency;
  for (const token of tokens) {
    const colon = token.indexOf(":");
    if (token.startsWith('"') || colon <= 0) continue;
    if (KEY_ALIASES[token.slice(0, colon).trim().toLowerCase()] !== "currency") continue;
    const { value, closed } = unquote(token.slice(colon + 1));
    if (!closed) continue;
    const code = value.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(code)) {
      problems.push({ token, message: "Currency needs a three-letter code such as EUR" });
      continue;
    }
    currency = code;
    changes.currency = code;
    recognised.push({ token, key: "currency", label: code });
  }

  for (const token of tokens) {
    const colon = token.indexOf(":");
    // A token that starts with a quote is free text, even if it contains a colon.
    if (token.startsWith('"') || colon <= 0) {
      free.push(token);
      continue;
    }

    const rawKey = token.slice(0, colon).trim().toLowerCase();
    const key = KEY_ALIASES[rawKey];
    if (!key) {
      problems.push({ token, message: `Unknown filter “${rawKey}”` });
      continue;
    }
    if (key === "currency") continue;

    const { value: rawValue, closed } = unquote(token.slice(colon + 1));
    if (!closed) continue;
    const value = rawValue.trim();
    if (!value) {
      problems.push({ token, message: `“${rawKey}” needs a value` });
      continue;
    }

    if (key === "level") {
      const parts = value.split(",");
      const codes = parts.map((part) => LEVEL(part));
      if (codes.some((code) => code === null)) {
        problems.push({
          token,
          message: "Not a study level: high school, undergraduate, postgraduate or doctorate",
        });
        continue;
      }
      const valid = codes.filter((code): code is NonNullable<typeof code> => code !== null);
      mergeList(changes, base, "levels", valid);
      recognised.push({
        token,
        key,
        label: valid.map((code) => LEVEL_LABELS[code]).join(", "),
      });
      continue;
    }

    if (key === "country") {
      const parts = value.split(",");
      const codes = parts.map((part) => part.trim().toUpperCase());
      if (codes.some((code) => !/^[A-Z]{2}$/.test(code))) {
        problems.push({ token, message: "Country needs a two-letter code such as DE" });
        continue;
      }
      mergeList(changes, base, "studyCountries", codes);
      recognised.push({
        token,
        key,
        label: codes.map((code) => countryName(code)).join(", "),
      });
      continue;
    }

    if (key === "citizen") {
      const code = value.toUpperCase();
      if (!/^[A-Z]{2}$/.test(code)) {
        problems.push({ token, message: "Citizenship needs a two-letter code such as IN" });
        continue;
      }
      changes.citizenship = code;
      recognised.push({ token, key, label: countryName(code) });
      continue;
    }

    if (key === "field") {
      const fields = value
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);
      if (fields.length === 0 || fields.some((field) => field.length > 160)) {
        problems.push({ token, message: "Field needs a name of at most 160 characters" });
        continue;
      }
      mergeList(changes, base, "disciplines", fields);
      recognised.push({ token, key, label: fields.join(", ") });
      continue;
    }

    if (key in ENUM_TOKENS) {
      const entry = ENUM_TOKENS[key as keyof typeof ENUM_TOKENS];
      const codes = value.split(",").map((part) => entry.match(part));
      if (codes.some((code) => code === null)) {
        problems.push({ token, message: `Not a valid ${key}: ${value}` });
        continue;
      }
      const valid = codes.filter((code): code is NonNullable<typeof code> => code !== null);
      mergeList(changes, base, entry.field, valid);
      const labels = entry.labels as Record<string, string>;
      recognised.push({
        token,
        key,
        label: valid.map((code) => labels[code] ?? code).join(", "),
      });
      continue;
    }

    if (key === "amount") {
      if (!currency) {
        problems.push({ token, message: "Add cur:EUR before an amount, so the range has a unit" });
        continue;
      }
      const range = parseAmountRange(value);
      if ("problem" in range) {
        problems.push({ token, message: range.problem });
        continue;
      }
      changes.amountMin = range.min;
      changes.amountMax = range.max;
      recognised.push({
        token,
        key,
        label: formatAmountRange(range.min, range.max, currency),
      });
      continue;
    }

    if (key === "deadline") {
      const date = parseDate(value);
      if (!date) {
        problems.push({ token, message: "Deadline needs YYYY-MM-DD, optionally after <" });
        continue;
      }
      changes.deadlineBefore = date;
      recognised.push({ token, key, label: `by ${formatDate(date)}` });
      continue;
    }

    if (key === "unknown") {
      const off = ["no", "false", "0"].includes(value.toLowerCase());
      const on = ["yes", "true", "1"].includes(value.toLowerCase());
      if (!off && !on) {
        problems.push({ token, message: "Unknown takes yes or no" });
        continue;
      }
      changes.includeUnknown = on;
      recognised.push({ token, key, label: on ? "Included" : "Excluded" });
      continue;
    }

    if (key === "sort") {
      const sort = SORT(value);
      if (!sort) {
        problems.push({ token, message: "Not a known sort" });
        continue;
      }
      changes.sort = sort;
      recognised.push({ token, key, label: SORT_LABELS[sort] });
    }
  }

  if (free.length > 0) {
    const text = free.join(" ").replace(/"/g, "").trim().slice(0, 200);
    changes.q = text;
    if (text) recognised.unshift({ token: text, key: "search", label: `“${text}”` });
  }

  return {
    filter: patchFilter(base, changes),
    recognised,
    problems,
  };
}
