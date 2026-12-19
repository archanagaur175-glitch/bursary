/**
 * Deterministic field extraction for the Edinburgh funding pages.
 *
 * Each helper reads only the visible page text and returns a claim with a
 * verbatim snippet, or null. "To be confirmed" figures, past-year witnesses and
 * ambiguous deadline sets are refused rather than cleaned up.
 */
import type { AwardType, EducationLevel, Recurrence, ScholarshipStatus } from "@bursary/schema";

import { normalizeCountry, type CountryIndex } from "../../normalize/country.js";
import { normalizeCurrency } from "../../normalize/currency.js";
import { normalizeDate } from "../../normalize/dates.js";
import {
  splitSentences,
  snippetAt,
  snippetFor,
  valueTextClaim,
  type ValueTextClaim,
} from "./page.js";

const EDUCATION_LEVELS: readonly EducationLevel[] = ["hs", "ug", "pg", "phd"];

const LEVEL_PATTERNS: Record<EducationLevel, RegExp> = {
  hs: /\bhigh school\b|\bsecondary school\b/i,
  ug: /\bundergraduate\b|\bbachelor'?s?\b/i,
  // "Postgraduate" alone also names offices and job titles ("Postgraduate
  // Research Office", "Dean of Postgraduate Research"), so it counts only when
  // it introduces a course of study; a named degree always counts.
  pg: /\bpostgraduate\b(?=\s+(?:taught|study|studies|programme|programmes|course|courses|degree|degrees|diploma))|\bmasters?\b|\bmaster'?s\b|\bmsc\b|\bllm\b|\bpgcert\b|\bpgdip\b/i,
  phd: /\bphd\b|\bdoctoral\b|\bdoctorate\b/i,
};

const MONEY = /(?:£|€|\$|GBP|EUR|USD)\s?([0-9][0-9,]*(?:\.[0-9]{1,2})?)/gi;
const HISTORICAL =
  /\bto be confirmed\b|\btbc\b|\byet to be (?:confirmed|announced)\b|\bthis was\b|\bthis is to be\b/i;
/**
 * A sentence that names an add-on rather than the award itself: a top-up, a
 * living-cost supplement or something "in addition to" the main support. Its
 * figure is real but it is not what the award is worth, so the amount stays
 * unknown instead of understating the award (D012).
 */
const SUPPLEMENT =
  /\bwill also be awarded\b|\balso (?:be )?awarded\b|\bin addition to\b|\btop[- ]?ups?\b|\bsupplementary\b|\bsupplement of\b/i;

const DATE_PATTERN =
  /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?[A-Za-z]{3,9}\s+\d{4}|[A-Za-z]{3,9}\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4}|\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{4})\b/g;

const DEADLINE_SENTENCE =
  /\bdeadline\b|\bclosing date\b|\bcloses?\b|\bapply\b[^.]{0,90}\bby\b|\bsubmitted\b[^.]{0,90}\bby\b|\bapplications?\b[^.]{0,90}\bby\b/i;
const PASSED_WORDING =
  /\b(?:deadline|closing date)\b[^.]{0,80}\b(?:has|have)\s+(?:now\s+)?passed\b|\b(?:applications?|round)\s+(?:is|are)\s+(?:now\s+)?closed\b/i;

const CITIZENSHIP_PATTERN =
  /\b(?:citizens?|nationals?)(?:\s*(?:,|and)\s*(?:permanent\s+)?residents?)?\s+of\s+([^.;]{3,220})/i;
const RESIDENCY_PATTERN = /\b(?:permanent\s+)?residents?\s+of\s+([^.;]{3,220})/i;

const COUNTRY_ALIASES: Record<string, string> = {
  "people s republic of china": "CN",
  prc: "CN",
  "republic of china": "TW",
};

export interface AmountClaim {
  min: number | null;
  max: number | null;
  currency: string;
  snippet: string;
}

export interface DeadlineClaim {
  deadline: string | null;
  snippet: string | null;
  explicitPassed: boolean;
  /** Every ISO date a deadline-like sentence stated, in page order. */
  dates: readonly string[];
}

export interface CountryClaim {
  codes: readonly string[];
  snippet: string;
}

export interface LevelClaim {
  levels: readonly EducationLevel[];
  snippet: string;
}

export interface FlagClaim {
  snippet: string;
}

function parseMoney(raw: string): number | null {
  const value = Number.parseFloat(raw.replace(/,/g, ""));
  if (!Number.isFinite(value) || value <= 0 || value > 10_000_000) return null;
  return value;
}

export { valueTextClaim };
export type { ValueTextClaim };

export function extractAmount(text: string): AmountClaim | null {
  for (const sentence of splitSentences(text)) {
    if (HISTORICAL.test(sentence.text)) continue;
    if (SUPPLEMENT.test(sentence.text)) continue;

    const matches = [...sentence.text.matchAll(MONEY)];
    if (matches.length === 0) continue;

    const first = matches[0];
    if (!first || first.index === undefined) continue;
    const firstValue = parseMoney(first[1] ?? "");
    if (firstValue === null) continue;
    const currency = normalizeCurrency(first[0]);
    if (currency === null) continue;

    const snippet = snippetAt(text, sentence.start + first.index, first[0].length);
    const second = matches[1];

    if (second && second.index !== undefined) {
      const secondValue = parseMoney(second[1] ?? "");
      const connector = sentence.text.slice(first.index + first[0].length, second.index).trim();
      const isRange =
        /^(?:-|–|—|to|and)$/i.test(connector) &&
        (/\bbetween\b|\bfrom\b|\brange\b/i.test(sentence.text) || /^(?:-|–|—|to)$/.test(connector));
      if (secondValue === null || !isRange || normalizeCurrency(second[0]) !== currency)
        return null;
      return {
        min: Math.min(firstValue, secondValue),
        max: Math.max(firstValue, secondValue),
        currency,
        snippet,
      };
    }

    if (/\bmaximum\b|\bup to\b|\bno more than\b/i.test(sentence.text)) {
      return { min: null, max: firstValue, currency, snippet };
    }
    if (/\bminimum\b|\bat least\b|\bno less than\b/i.test(sentence.text)) {
      return { min: firstValue, max: null, currency, snippet };
    }
    return { min: firstValue, max: firstValue, currency, snippet };
  }

  return null;
}

/** A stated non-numeric benefit phrase, refusing historical and add-on wording. */
export function extractValueText(text: string): ValueTextClaim | null {
  return valueTextClaim(text, (sentence) => HISTORICAL.test(sentence) || SUPPLEMENT.test(sentence));
}

interface DatedSentence {
  value: string;
  at: number;
  length: number;
}

function datesIn(text: string): DatedSentence[] {
  const dates: DatedSentence[] = [];
  DATE_PATTERN.lastIndex = 0;
  for (const match of text.matchAll(DATE_PATTERN)) {
    const value = normalizeDate(match[0].replace(/\s+of\s+/i, " "));
    if (value !== null && match.index !== undefined) {
      dates.push({ value, at: match.index, length: match[0].length });
    }
  }
  return dates;
}

export function extractDeadline(text: string): DeadlineClaim {
  const dates = new Map<string, { at: number; length: number }>();
  let explicitPassed = false;

  for (const sentence of splitSentences(text)) {
    if (!DEADLINE_SENTENCE.test(sentence.text)) continue;
    if (PASSED_WORDING.test(sentence.text)) explicitPassed = true;

    for (const date of datesIn(sentence.text)) {
      if (!dates.has(date.value)) {
        dates.set(date.value, {
          at: sentence.start + date.at,
          length: date.length,
        });
      }
    }
  }

  const unique = [...dates.keys()];
  if (unique.length !== 1) {
    return { deadline: null, snippet: null, explicitPassed, dates: unique };
  }

  const only = dates.get(unique[0] ?? "");
  const deadline = unique[0] ?? null;
  if (only === undefined || deadline === null) {
    return { deadline: null, snippet: null, explicitPassed, dates: unique };
  }

  return {
    deadline,
    snippet: snippetAt(text, only.at, only.length),
    explicitPassed,
    dates: unique,
  };
}

/**
 * Sentences that mention a level but do not describe this award: related-link
 * menus, EDI statements about widening access, prior-degree exclusions
 * ("not have already obtained a postgraduate degree"), qualification rules
 * ("completed an undergraduate degree"), a pathway to a further degree, and
 * document lists that only repeat a scheme name. A level is claimed only from
 * the page's own description of what the award is for.
 */
const LEVEL_NOISE =
  /\bwidening access\b|\bmust have\b|\bexpect to obtain\b|\balready (?:obtained|hold|holds)\b|\bcompleted? (?:all components of )?an? undergraduate\b|\bfinal year of (?:their|the) undergraduate\b|\bpathway to\b[^.]{0,40}\b(?:further study|phd)\b|\b(?:PDF|DOCX)\b|\(\s*\d+(?:\.\d+)?\s?KB\s*\/|\bhonours degree at undergraduate level\b|\bdegree at undergraduate level\b/i;

const LEVEL_PATTERN = new RegExp(
  EDUCATION_LEVELS.map((level) => LEVEL_PATTERNS[level].source).join("|"),
  "i",
);

/**
 * Claim only the levels the evidence snippet itself names. A page often
 * mentions "postgraduate study" in an unrelated sentence, and the levels field
 * carries a single snippet, so a level without that sentence would be an
 * unproven claim (D012). The sentence that names the most levels wins.
 */
export function extractLevels(text: string): LevelClaim | null {
  const footer = /\bRelated Links\b/.exec(text);
  const scope = footer && footer.index > text.length * 0.4 ? text.slice(0, footer.index) : text;

  let best: { levels: EducationLevel[]; start: number; length: number } | null = null;
  for (const sentence of splitSentences(scope)) {
    if (LEVEL_NOISE.test(sentence.text)) continue;
    const local = EDUCATION_LEVELS.filter((level) => LEVEL_PATTERNS[level].test(sentence.text));
    if (local.length === 0) continue;
    if (best !== null && local.length <= best.levels.length) continue;
    const match = LEVEL_PATTERN.exec(sentence.text);
    if (!match || match.index === undefined) continue;
    best = { levels: local, start: sentence.start + match.index, length: match[0].length };
  }

  if (best === null) return null;
  const snippet = snippetAt(scope, best.start, best.length);
  const stated = EDUCATION_LEVELS.filter((level) => LEVEL_PATTERNS[level].test(snippet));
  if (stated.length === 0) return null;
  return { levels: stated, snippet };
}

function countriesFrom(list: string, index: CountryIndex | null): string[] {
  if (index === null) return [];
  const cleaned = list
    .split(
      /\s*(?:,|;|&|\band\b|\bor\b)\s*|\s+(?:who|which|that|applying|at the time|and who|and have|and must|for|in|on)\b.*$/i,
    )
    .map((part) =>
      part
        .replace(/^the\s+/i, "")
        .replace(/[().]+$/g, "")
        .trim(),
    )
    .filter((part) => part.length > 0);

  const codes = new Set<string>();
  for (const part of cleaned) {
    const alias =
      COUNTRY_ALIASES[
        part
          .toLowerCase()
          .replace(/[^a-z]+/g, " ")
          .trim()
      ];
    const code = alias ?? normalizeCountry(part, index);
    if (code) codes.add(code);
  }
  return [...codes].sort();
}

export function extractCountries(
  text: string,
  index: CountryIndex | null,
): { citizenship: CountryClaim | null; residency: CountryClaim | null } {
  const citizenship = snippetFor(text, CITIZENSHIP_PATTERN);
  const residency = snippetFor(text, RESIDENCY_PATTERN);

  const citizenshipCodes = citizenship
    ? countriesFrom(CITIZENSHIP_PATTERN.exec(text)?.[1] ?? "", index)
    : [];
  const residencyCodes = residency
    ? countriesFrom(RESIDENCY_PATTERN.exec(text)?.[1] ?? "", index)
    : [];

  return {
    citizenship:
      citizenshipCodes.length > 0 && citizenship
        ? { codes: citizenshipCodes, snippet: citizenship.snippet }
        : null,
    residency:
      residencyCodes.length > 0 && residency
        ? { codes: residencyCodes, snippet: residency.snippet }
        : null,
  };
}

export function extractStudyCountries(text: string): CountryClaim | null {
  const claim = snippetFor(text, /University of Edinburgh|United Kingdom|\bUK\b/);
  if (!claim) return null;
  return { codes: ["GB"], snippet: claim.snippet };
}

export function extractMerit(text: string): FlagClaim | null {
  const claim = snippetFor(text, /\bacademic merit\b|\boutstanding academic\b|\bmerit\b/i);
  return claim ? { snippet: claim.snippet } : null;
}

export function extractNeed(text: string): { value: boolean; snippet: string } | null {
  const negative = snippetFor(
    text,
    /\bfinancial status\b[^.]{0,80}\bnot\s+(?:taken into account|considered)\b/i,
  );
  if (negative) return { value: false, snippet: negative.snippet };

  const positive = snippetFor(
    text,
    /\bunable to afford\b|\bfinancial need\b|\bfinancial hardship\b/i,
  );
  return positive ? { value: true, snippet: positive.snippet } : null;
}

export function inferAwardType(title: string, text: string): AwardType {
  if (/\bfellowship\b/i.test(title)) return "fellowship";
  const full = /\bfull tuition\b|\ball tuition fees\b|\btuition fees?\b/i.test(text);
  const stipend = /\bstipend\b|\bliving costs?\b|\bmaintenance\b|\bmonthly\b/i.test(text);
  if (full && stipend) return "full_ride";
  if (full) return "tuition_only";
  if (stipend) return "stipend";
  return "grant";
}

export function inferRecurrence(text: string): Recurrence {
  return /\b(?:each|every)\s+year\b|\bannual(?:ly)?\b/i.test(text) ? "annual" : "unknown";
}

export function statusFor(deadline: DeadlineClaim, fetchedAt: string): ScholarshipStatus {
  if (deadline.deadline !== null) {
    return deadline.deadline >= fetchedAt ? "active" : "closed";
  }
  // Several stated dates can mix a passed school with a future one; a single
  // future date keeps the award open. Only with no dates at all does explicit
  // "deadline has now passed" wording decide.
  if (deadline.dates.length > 0) {
    return deadline.dates.some((date) => date >= fetchedAt) ? "active" : "closed";
  }
  if (deadline.explicitPassed) return "closed";
  return "active";
}
