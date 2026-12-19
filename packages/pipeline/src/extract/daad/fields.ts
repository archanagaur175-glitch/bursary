/**
 * Deterministic field extraction for DAAD scholarship-database detail pages.
 *
 * Every helper reads only the section bodies the page fetched, returns a claim
 * with a verbatim snippet, or null. Effort comes from the application sections;
 * level, amount, stated benefit text and language claims keep the sentence that
 * states them. A stated level and a stated value (numeric amount or benefit
 * text) are required; a silent effort is left null (CR-17, D012, D013, D065).
 */
import type { AwardType, EducationLevel, EffortLevel, Recurrence } from "@bursary/schema";

import { classifyEffort } from "../../normalize/effort.js";
import {
  snippetAt,
  snippetFor,
  splitSentences,
  valueTextClaim,
  type ValueTextClaim,
} from "../text.js";
import type { DaadSection } from "./page.js";

export const DESCRIPTION_SECTION =
  /^(Objective|Who can apply\?|What can be funded\?|What is supported\?|Duration of the funding|Duration of funding)$/i;

const APPLICATION_SECTION =
  /application documents|application procedure|application requirements|submitting an application/i;

const VALUE_SECTION = /^(Value|What can be funded\?|What is supported\?)$/i;

const LEVEL_PATTERNS: Record<EducationLevel, RegExp> = {
  hs: /\bhigh school\b|\bsecondary school\b/i,
  ug: /\bundergraduate\b|\bbachelor(?:['’]s)?\b|\bfirst (?:university |academic )?degree\b/i,
  pg: /\bpostgraduate\b(?=\s+(?:course|courses|study|studies|programme|programmes|degree|degrees|or\b|and\b|level))|\bmaster(?:['’]s)?\b|\bmasters\b|\bM\.?\s?Sc\b/i,
  phd: /\bdoctoral\b|\bdoctorate\b|\bdoctor(?:al)?\s+candidates?\b|\bPhD\b|\bPh\.?\s?D\.?\b|\bpostdoc(?:toral)?\b/i,
};

const EDUCATION_LEVELS: readonly EducationLevel[] = ["hs", "ug", "pg", "phd"];

const LEVEL_NOISE =
  /\bfirst (?:university |academic )?degree\b|\bfirst degree\b|\b(?:earned|obtained|completed|hold|holds|have|has)\b[^.]{0,50}\b(?:master['’]?s?|bachelor['’]?s?|diplom)\b|\balready (?:have|hold|holds|obtained|completed)\b[^.]{0,50}\b(?:master|bachelor|degree|diplom)\b|\(not an undergraduate course\)/i;

const LEVEL_PATTERN = new RegExp(
  EDUCATION_LEVELS.map((level) => LEVEL_PATTERNS[level].source).join("|"),
  "i",
);

const MONTHLY_CUE =
  /\b(?<!first\s)monthly\s+(?:scholarship\s+|fellowship\s+|research\s+)?(?:payments?|instalments?|rates?)\b|\b(?:scholarship|fellowship)\s+payments?\b(?:[^.]|\d\.\d){0,40}?\b(?:a month|per month)\b/gi;
const BENEFIT_BOUNDARY =
  /\b(?:payments?\s+towards|travel|allowances?|insurance|tuition|fees?|subsid(?:y|ies)|lump\s+sum|family|accompanying|rent|health|one[- ]time|one[- ]off|annual(?:ly)?|study|research)\b/i;
const AMOUNT_TOKEN =
  /(?:€\s?([0-9][0-9.,]*)(?:\.-)?\s?(?:EUR|euros?)?|\b([0-9][0-9.,]*)\s?(?:€|EUR|euros?)\b)/gi;

const LANGUAGE_STANDARD =
  /The language of instruction for study (?:programmes|courses) in Germany is German\.\s*In international programmes?, the language of instruction is English, or German and English\./i;
const LANGUAGE_ANCHOR = /For (?:study )?courses? in (German|English)/i;

export interface LevelClaim {
  levels: EducationLevel[];
  snippet: string;
}

export interface AmountClaim {
  amount: number;
  currency: string;
  snippet: string;
}

export interface LanguageClaim {
  codes: string[];
  snippet: string;
}

/** Classify only the sections that describe the application work. */
export function extractEffort(sections: readonly DaadSection[]): EffortLevel | null {
  const text = sections
    .filter((section) => APPLICATION_SECTION.test(section.heading))
    .map((section) => section.body)
    .join(" ");
  return classifyEffort(text);
}

export function extractLevels(
  titleRaw: string,
  sections: readonly DaadSection[],
): LevelClaim | null {
  const scopes = [
    titleRaw,
    ...sections.filter((section) => DESCRIPTION_SECTION.test(section.heading)).map((s) => s.body),
  ];

  let best: { local: EducationLevel[]; snippet: string } | null = null;
  for (const body of scopes) {
    for (const sentence of splitSentences(body)) {
      if (LEVEL_NOISE.test(sentence.text)) continue;
      const local = EDUCATION_LEVELS.filter((level) => LEVEL_PATTERNS[level].test(sentence.text));
      if (local.length === 0) continue;
      if (best !== null && local.length <= best.local.length) continue;
      const match = LEVEL_PATTERN.exec(sentence.text);
      if (!match || match.index === undefined) continue;
      best = {
        local,
        snippet: snippetAt(body, sentence.start + match.index, match[0].length),
      };
    }
  }
  if (!best) return null;
  const stated = EDUCATION_LEVELS.filter((level) => LEVEL_PATTERNS[level].test(best.snippet));
  if (stated.length === 0) return null;
  return { levels: stated, snippet: best.snippet };
}

function parseAmountNumber(raw: string): number | null {
  let cleaned = raw.replace(/\.-$/, "");
  if (/^\d{1,3}(?:\.\d{3})+$/.test(cleaned)) cleaned = cleaned.replace(/\./g, "");
  else if (/^\d{1,3}(?:,\d{3})+$/.test(cleaned)) cleaned = cleaned.replace(/,/g, "");
  else cleaned = cleaned.replace(/,/g, ".");
  const value = Number.parseFloat(cleaned);
  if (!Number.isFinite(value) || value <= 0 || value > 10_000_000) return null;
  return value;
}

export function extractAmount(sections: readonly DaadSection[]): AmountClaim | null {
  for (const section of sections) {
    if (!/^Value$/i.test(section.heading)) continue;
    const body = section.body;
    MONTHLY_CUE.lastIndex = 0;
    const cues = [...body.matchAll(MONTHLY_CUE)];
    if (cues.length !== 1) continue;
    const cue = cues[0];
    if (!cue || cue.index === undefined) continue;
    const afterCue = cue.index + cue[0].length;
    const rest = body.slice(afterCue);
    const boundary = BENEFIT_BOUNDARY.exec(rest);
    const window = body.slice(cue.index, boundary ? afterCue + boundary.index : body.length);
    AMOUNT_TOKEN.lastIndex = 0;
    const amounts = [...window.matchAll(AMOUNT_TOKEN)];
    if (amounts.length !== 1) continue;
    const token = amounts[0];
    if (!token || token.index === undefined) continue;
    const value = parseAmountNumber(token[1] ?? token[2] ?? "");
    if (value === null) continue;
    return {
      amount: value,
      currency: "EUR",
      snippet: snippetAt(body, cue.index + token.index, token[0].length),
    };
  }
  return null;
}

/** A stated non-numeric benefit phrase from the value sections. */
export function extractValueText(sections: readonly DaadSection[]): ValueTextClaim | null {
  for (const section of sections) {
    if (!VALUE_SECTION.test(section.heading)) continue;
    const claim = valueTextClaim(section.body);
    if (claim) return claim;
  }
  return null;
}

export function extractLanguage(sections: readonly DaadSection[]): LanguageClaim | null {
  const bodies = sections
    .filter((section) => /language/i.test(section.heading))
    .map((section) => section.body);
  if (bodies.length === 0) return null;

  const body = bodies.join(" ");
  const standard = LANGUAGE_STANDARD.exec(body);
  if (standard) return { codes: ["de", "en"], snippet: standard[0] };

  const claim = snippetFor(body, LANGUAGE_ANCHOR);
  if (!claim) return null;
  const anchor = LANGUAGE_ANCHOR.exec(body);
  const code = anchor?.[1]?.toLowerCase() === "german" ? "de" : "en";
  return { codes: [code], snippet: claim.snippet };
}

export function inferAwardType(title: string): AwardType {
  if (/\bfellowships?\b/i.test(title)) return "fellowship";
  if (/\bgrants?\b/i.test(title)) return "grant";
  return "stipend";
}

export function inferRecurrence(text: string): Recurrence {
  return /\b(?:each|every)\s+year\b|\bannual(?:ly)?\b|\bonce\s+a\s+year\b/i.test(text)
    ? "annual"
    : "unknown";
}
