/**
 * Deterministic award type and recurrence inference for the generic reader.
 *
 * A type is claimed only from wording the page uses; anything unrecognised
 * falls back to the neutral `grant` award type and `unknown` recurrence rather
 * than a guessed cadence.
 */
import type { AwardType, Recurrence } from "@bursary/schema";

const FELLOWSHIP = /\bfellowships?\b/i;
const FULL_TUITION =
  /\bfull tuition\b|\bfull (?:tuition )?fees?\b|\btuition(?: and fees?)? (?:is|are) (?:fully )?(?:covered|waived|paid)\b|\bcovers? (?:the )?full (?:cost of )?tuition\b|\b(?:tuition|fees?) waiver\b/i;
const STIPEND =
  /\bstipend\b|\bliving costs?\b|\bmaintenance (?:grant|allowance|stipend)\b|\bmonthly allowance\b/i;

export function inferAwardType(title: string, text: string): AwardType {
  const full = FULL_TUITION.test(title) || FULL_TUITION.test(text);
  const stipend = STIPEND.test(title) || STIPEND.test(text);
  if (full && stipend) return "full_ride";
  if (FELLOWSHIP.test(title)) return "fellowship";
  if (full) return "tuition_only";
  if (stipend) return "stipend";
  return "grant";
}

const ONE_TIME =
  /\bnon[- ]?renewable\b|\bone[- ]?time\b|\bsingle[- ]?(?:payment|award|grant)\b|\bnot renewable\b/i;
const BIANNUAL =
  /\bbiannual(?:ly)?\b|\btwice a year\b|\bper semester\b|\beach semester\b|\bsemester(?:ly)?\b/i;
const ANNUAL = /\bannual(?:ly)?\b|\beach year\b|\bevery year\b|\byearly\b|\brenewable\b/i;
const ROLLING = /\brolling\b|\bongoing\b|\bcontinuous(?:ly)?\b|\bno (?:fixed )?deadline\b/i;

export function inferRecurrence(text: string): Recurrence {
  if (ONE_TIME.test(text)) return "one_time";
  if (BIANNUAL.test(text)) return "biannual";
  if (ANNUAL.test(text)) return "annual";
  if (ROLLING.test(text)) return "rolling";
  return "unknown";
}
