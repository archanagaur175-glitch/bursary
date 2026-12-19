/**
 * Study-level extraction for the generic evidence-backed reader.
 *
 * A level is claimed only when the bounded evidence snippet itself names it.
 * The sentence naming the most levels wins; noise about prior degrees,
 * widening access, pathway programmes and explicit exclusions is skipped so a
 * mention of "undergraduate" in a rule cannot become the award's level.
 */
import type { EducationLevel } from "@bursary/schema";

import { snippetAt, splitSentences } from "../text.js";

export const EDUCATION_LEVELS: readonly EducationLevel[] = ["hs", "ug", "pg", "phd"];

export interface LevelClaim {
  levels: EducationLevel[];
  snippet: string;
}

const LEVEL_PATTERNS: Record<EducationLevel, RegExp> = {
  hs: /\bhigh school\b|\bsecondary school\b/i,
  ug: /\bundergraduate\b|\bbachelor'?s?\b|\bassociate'?s? degree\b|\bfirst (?:university |academic )?degree\b/i,
  pg: /\bpostgraduate\b(?=\s+(?:taught|study|studies|programme|programmes|programs?|course|courses|degree|degrees|diploma|students?|level|and\b|or\b))|\bgraduate\b(?=\s+(?:study|studies|programme|programmes|programs?|course|courses|degree|degrees|diploma|students?|level|school\b|fellowships?))|\bmaster'?s?\b|\bmasters\b|\bmba\b|\bmsc\b|\bm\.?\s?sc\b|\bllm\b|\bpgcert\b|\bpgdip\b/i,
  phd: /\bph\.?\s?d\.?\b|\bdoctoral\b|\bdoctorate\b|\bdoctor of philosophy\b/i,
};

const LEVEL_PATTERN = new RegExp(
  EDUCATION_LEVELS.map((level) => LEVEL_PATTERNS[level].source).join("|"),
  "i",
);

const LEVEL_NOISE =
  /\bwidening access\b|\bmust have\b|\bexpect to obtain\b|\balready (?:obtained|hold|holds)\b|\bcompleted? (?:all components of )?an? undergraduate\b|\bfinal year of (?:their|the) undergraduate\b|\bpathway to\b[^.]{0,40}\b(?:further study|phd)\b|\b(?:PDF|DOCX)\b|\(\s*\d+(?:\.\d+)?\s?KB\s*\/|\bhonours degree at undergraduate level\b|\bdegree at undergraduate level\b|\bmust not (?:already )?(?:have|hold|earned|completed|obtain)\b/i;

const LEVEL_EXCLUSION =
  /\b(?:not|never)\s+(?:open|available|eligible)\s+to\b|\bineligible\b|\bnot\s+eligible\b|\bdoes\s+not\s+(?:cover|apply|support|accept)\b|\bexclud(?:es?|ing)\b|\bunavailable\s+to\b|\bcannot\s+be\s+awarded\b/i;

interface Candidate {
  local: EducationLevel[];
  at: number;
  length: number;
}

export function extractLevels(text: string): LevelClaim | null {
  const footer = /\bRelated Links\b/i.exec(text);
  const scope = footer && footer.index > text.length * 0.4 ? text.slice(0, footer.index) : text;

  const candidates: Candidate[] = [];
  for (const sentence of splitSentences(scope)) {
    if (LEVEL_NOISE.test(sentence.text) || LEVEL_EXCLUSION.test(sentence.text)) continue;
    const local = EDUCATION_LEVELS.filter((level) => LEVEL_PATTERNS[level].test(sentence.text));
    if (local.length === 0) continue;
    const match = LEVEL_PATTERN.exec(sentence.text);
    if (!match || match.index === undefined) continue;
    candidates.push({
      local,
      at: sentence.start + match.index,
      length: match[0].length,
    });
  }

  candidates.sort((left, right) => right.local.length - left.local.length);
  for (const candidate of candidates) {
    const snippet = snippetAt(scope, candidate.at, candidate.length);
    const stated = EDUCATION_LEVELS.filter((level) => LEVEL_PATTERNS[level].test(snippet));
    if (stated.length === 0) continue;
    return { levels: stated, snippet };
  }
  return null;
}
