/**
 * Deadline extraction for the generic evidence-backed reader.
 *
 * Split-sentence guards keep times (`p.m.`) and abbreviations (`U.S.`, `Ph.D.`,
 * `Jan.`) inside one sentence so a deadline cue and its date stay together.
 * One distinct stated date becomes the deadline; a sentence naming several
 * dates resolves only when a strong deadline cue points to exactly one of them
 * and no alternative (`or`, `/`) joins another. Otherwise the date is left
 * unknown (never guessed) while the stated dates still drive status.
 */
import type { ScholarshipStatus } from "@bursary/schema";

import { normalizeDate } from "../../normalize/dates.js";
import { snippetAt, splitSentences, type Sentence } from "../text.js";

const DATE_SOURCE =
  "\\b(?:\\d{4}[./-]\\d{1,2}[./-]\\d{1,2}|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?[A-Za-z]{3,9}\\.?,?\\s+\\d{4}|[A-Za-z]{3,9}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}|\\d{1,2}[./-]\\d{1,2}[./-]\\d{4})\\b";

const DEADLINE_SENTENCE =
  /\bdeadline\b|\bclosing date\b|\b(?:applications?|submissions?|entries|nominations?|registration|portal|intake|round)\s+closes?\b|\bcloses?\s+(?:on|by|at)\b|\bapply\b[^.;]{0,90}\bby\b|\bsubmitted\b[^.;]{0,90}\bby\b|\bapplications?\b[^.;]{0,90}\bby\b|\bdue\s+(?:by|on)\b|\bno later than\b|\bclosing\s+on\b/i;

const NO_LATER_THAN = /\bno\s+later\s+than\b/i;
// "no later than <date>" inside an eligibility sentence (degree, GPA, age,
// citizenship, residency, enrollment) states a qualification cut-off, not an
// application deadline. A genuine submission cue keeps it as a deadline.
const ELIGIBILITY_TERMS =
  /\b(?:degre(?:e|es)|graduat(?:e|ed|ing|ion)|gpa|grade\s+point|age|citizenship|citizen|residen(?:cy|t)|enrolled|enrollment|bachelor'?s?|master'?s?|associate'?s?|diploma|credits?|coursework|standing|discipline|major|university|college|institution|academic)\b/i;
const SUBMISSION_CUE =
  /\b(?:submitted|submit|submission|submitting|apply|applying|due|received|postmarked|filed|closes?|closing|deadline)\b/i;

function isEligibilityNoLaterThan(sentence: string): boolean {
  const match = NO_LATER_THAN.exec(sentence);
  if (!match || !ELIGIBILITY_TERMS.test(sentence)) return false;
  // Only a submission cue near the cut-off makes it a deadline; a distant
  // "eligible to apply" later in the same long sentence is still eligibility.
  const at = match.index;
  const window = sentence.slice(
    Math.max(0, at - 120),
    Math.min(sentence.length, at + match[0].length + 120),
  );
  return !SUBMISSION_CUE.test(window);
}

const PASSED_WORDING =
  /\b(?:deadline|closing date)\b[^.;]{0,80}\b(?:has|have)\s+(?:now\s+)?passed\b|\b(?:applications?|round)\s+(?:is|are)\s+(?:now\s+)?closed\b/i;

const STRONG_CUE_SOURCE = [
  "final\\s+deadline",
  "submission\\s+deadline",
  "deadline",
  "closing\\s+date",
  "close\\s+date",
  "due\\s+date",
  "(?:applications?|nominations?|entries|submissions?)\\s+(?:close|are\\s+due|due)",
  "apply(?:ing)?\\s+by",
  "closes?",
  "closing\\s+on",
  "must\\s+be\\s+(?:submitted|received|postmarked|filed)\\s+(?:by|on\\s+or\\s+before)",
  "(?:received|submitted)\\s+by",
  "no\\s+later\\s+than",
  "due\\s+(?:by|on)",
  "\\b(?:apply|applying|submit|submitting|submitted|nominate|nominating|applications?)\\b[^.;]{0,90}?\\bby\\b",
].join("|");

const MAX_CUE_GAP = 150;

const PROTECTED_END =
  /(?:\b(?:p\.m|a\.m|u\.s|u\.k|ph\.d|m\.s|m\.a|m\.b\.a|b\.a|b\.s|ed\.d|d\.phil|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|e\.g|i\.e|vs|etc|no|fig|dr|prof|mr|mrs|ms|st))\.$/i;

export interface DeadlineClaim {
  deadline: string | null;
  snippet: string | null;
  explicitPassed: boolean;
  /** Every ISO date stated in a deadline-like sentence, unique in page order. */
  dates: readonly string[];
}

export interface DeadlineOptions {
  /** Interpret ambiguous numeric dates as month/day/year instead of day/month/year. */
  dayFirst?: boolean;
}

interface DatedOccurrence {
  value: string;
  at: number;
  length: number;
  raw: string;
}

/**
 * Sentence splitter that rejoins fragments broken after dotted abbreviations
 * (`5 p.m. on 15 January`, `U.S. citizens`, `Jan. 15, 2027`, `Ph.D.`).
 */
export function splitDeadlineSentences(text: string): Sentence[] {
  const merged: Array<{ start: number; end: number; text: string }> = [];
  for (const sentence of splitSentences(text)) {
    const end = sentence.start + sentence.text.length;
    const last = merged[merged.length - 1];
    if (last && PROTECTED_END.test(last.text)) {
      last.end = end;
      last.text = text.slice(last.start, last.end);
    } else {
      merged.push({ start: sentence.start, end, text: sentence.text });
    }
  }
  return merged.map(({ start, text: value }) => ({ start, text: value }));
}

function occurrencesIn(text: string, dayFirst: boolean): DatedOccurrence[] {
  const occurrences: DatedOccurrence[] = [];
  for (const match of text.matchAll(new RegExp(DATE_SOURCE, "g"))) {
    if (match.index === undefined) continue;
    const value = normalizeDate(match[0].replace(/\s+of\s+/i, " "), { dayFirst });
    if (value === null) continue;
    occurrences.push({
      value,
      at: match.index,
      length: match[0].length,
      raw: match[0],
    });
  }
  return occurrences;
}

interface CueRange {
  start: number;
  end: number;
}

function cueGap(date: DatedOccurrence, cue: CueRange): number {
  if (date.at >= cue.end) return date.at - cue.end;
  const dateEnd = date.at + date.length;
  if (dateEnd <= cue.start) return cue.start - dateEnd;
  return 0;
}

function hasAlternativeConnector(
  sentence: string,
  dates: readonly DatedOccurrence[],
  value: string,
): boolean {
  const pointed = dates.filter((date) => date.value === value);
  for (const first of pointed) {
    for (const other of dates) {
      if (other.value === first.value) continue;
      const [left, right] = first.at < other.at ? [first, other] : [other, first];
      const between = sentence.slice(left.at + left.length, right.at).trim();
      if (/^or$/i.test(between) || between === "/") return true;
    }
  }
  return false;
}

function cueRanges(sentence: string): CueRange[] {
  const cues: CueRange[] = [];
  for (const match of sentence.matchAll(new RegExp(STRONG_CUE_SOURCE, "gi"))) {
    if (match.index === undefined) continue;
    cues.push({ start: match.index, end: match.index + match[0].length });
  }
  return cues;
}

function nearestGap(date: DatedOccurrence, cues: readonly CueRange[]): number {
  let best = Number.POSITIVE_INFINITY;
  for (const cue of cues) {
    const gap = cueGap(date, cue);
    if (gap < best) best = gap;
  }
  return best;
}

function resolveMultiDate(
  sentence: string,
  dates: readonly DatedOccurrence[],
): DatedOccurrence | null {
  const cues = cueRanges(sentence);
  if (cues.length === 0) return null;

  const pointed = new Set<string>();
  for (const cue of cues) {
    let best: DatedOccurrence | null = null;
    let bestGap = Number.POSITIVE_INFINITY;
    let tie = false;
    for (const date of dates) {
      const gap = cueGap(date, cue);
      if (gap < bestGap) {
        best = date;
        bestGap = gap;
        tie = false;
      } else if (gap === bestGap && best !== null && date.value !== best.value) {
        tie = true;
      }
    }
    // A cue far from every date belongs to another thought in a long sentence.
    if (best === null || bestGap > MAX_CUE_GAP) continue;
    if (tie) return null;
    pointed.add(best.value);
  }

  if (pointed.size !== 1) return null;
  const value = [...pointed][0] ?? "";
  if (hasAlternativeConnector(sentence, dates, value)) return null;
  return dates.find((date) => date.value === value) ?? null;
}

export function extractDeadline(text: string, options: DeadlineOptions = {}): DeadlineClaim {
  const dayFirst = options.dayFirst !== false;
  const allDates = new Map<string, true>();
  const resolved = new Map<string, { at: number; length: number; raw: string }>();
  let explicitPassed = false;
  let ambiguous = false;

  for (const sentence of splitDeadlineSentences(text)) {
    if (!DEADLINE_SENTENCE.test(sentence.text)) continue;
    if (isEligibilityNoLaterThan(sentence.text)) continue;
    if (PASSED_WORDING.test(sentence.text)) explicitPassed = true;

    const dates = occurrencesIn(sentence.text, dayFirst);
    for (const date of dates) allDates.set(date.value, true);
    if (dates.length === 0) continue;

    const distinct = new Set(dates.map((date) => date.value));
    let chosen: DatedOccurrence | null = null;
    if (distinct.size === 1) {
      const cues = cueRanges(sentence.text);
      const near = cues.length > 0 && dates.some((date) => nearestGap(date, cues) <= MAX_CUE_GAP);
      if (near) chosen = dates[0] ?? null;
    } else {
      chosen = resolveMultiDate(sentence.text, dates);
    }
    if (chosen === null) {
      ambiguous = true;
      continue;
    }
    if (!resolved.has(chosen.value)) {
      resolved.set(chosen.value, {
        at: sentence.start + chosen.at,
        length: chosen.length,
        raw: chosen.raw,
      });
    }
  }

  const dates = [...allDates.keys()];
  if (ambiguous || resolved.size !== 1) {
    return { deadline: null, snippet: null, explicitPassed, dates };
  }

  const entry = [...resolved.values()][0];
  const deadline = [...resolved.keys()][0] ?? null;
  if (!entry || deadline === null) {
    return { deadline: null, snippet: null, explicitPassed, dates };
  }
  const snippet = snippetAt(text, entry.at, entry.length);
  if (!snippet.includes(entry.raw)) {
    return { deadline: null, snippet: null, explicitPassed, dates };
  }
  return { deadline, snippet, explicitPassed, dates };
}

export function statusFor(deadline: DeadlineClaim, fetchedAt: string): ScholarshipStatus {
  if (deadline.deadline !== null) {
    return deadline.deadline >= fetchedAt ? "active" : "closed";
  }
  if (deadline.dates.length > 0) {
    return deadline.dates.some((date) => date >= fetchedAt) ? "active" : "closed";
  }
  if (deadline.explicitPassed) return "closed";
  return "active";
}
