/**
 * Human labels for the codes the filter and the facets carry.
 *
 * Codes stay canonical everywhere else; only the interface turns them into
 * words, and an unmapped value falls back to itself rather than disappearing.
 */
import type {
  AwardType,
  EducationLevel,
  EffortLevel,
  FilterSort,
  Recurrence,
  ScholarshipStatus,
  StudyLanguage,
} from "@bursary/schema";

import type { FacetName } from "./plan";

import { COUNTRY_NAMES } from "./country-names";

export const LEVEL_LABELS: Record<EducationLevel, string> = {
  hs: "High school",
  ug: "Undergraduate",
  pg: "Postgraduate",
  phd: "Doctorate",
};

export const AWARD_TYPE_LABELS: Record<AwardType, string> = {
  one_time: "One-off",
  renewable: "Renewable",
  full_ride: "Full ride",
  tuition_only: "Tuition only",
  stipend: "Stipend",
  fellowship: "Fellowship",
  grant: "Grant",
};

export const EFFORT_LABELS: Record<EffortLevel, string> = {
  no_essay: "No essay",
  short_form: "Short form",
  essay: "Essay",
  essay_refs: "Essay + references",
  full_portfolio: "Full portfolio",
};

export const STATUS_LABELS: Record<ScholarshipStatus, string> = {
  active: "Open now",
  upcoming: "Upcoming",
  rolling: "Rolling",
  closed: "Closed",
  expected: "Expected",
  unverified: "Unverified",
};

export const SORT_LABELS: Record<FilterSort, string> = {
  deadline: "Deadline",
  amount: "Amount",
  effort: "Effort",
  newest: "Newest",
  relevance: "Relevance",
};

export const RECURRENCE_LABELS: Record<Recurrence, string> = {
  annual: "Annual",
  biannual: "Twice a year",
  rolling: "Rolling",
  one_time: "One-off",
  unknown: "Unknown",
};

export const LANGUAGE_LABELS: Record<StudyLanguage, string> = {
  ar: "Arabic",
  de: "German",
  en: "English",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  ja: "Japanese",
  ko: "Korean",
  nl: "Dutch",
  pt: "Portuguese",
  ru: "Russian",
  zh: "Chinese",
};

/**
 * A stated language can arrive as a code or a plain name ("de" or "German"),
 * because award `language` is free text. Codes map to their label; an unknown
 * value falls back to itself rather than disappearing.
 */
export function languageName(value: string): string {
  const trimmed = value.trim();
  const lower = trimmed.toLowerCase();
  if (lower in LANGUAGE_LABELS) return LANGUAGE_LABELS[lower as StudyLanguage];
  const byLabel = Object.entries(LANGUAGE_LABELS).find(
    ([, label]) => label.toLowerCase() === lower,
  );
  return byLabel ? byLabel[1] : trimmed;
}

/**
 * The committed ISO name, not `Intl.DisplayNames`: Node and the browser ship
 * different ICU data, and a server/client difference here breaks hydration.
 * An unknown code falls back to itself rather than disappearing.
 */
export function countryName(code: string): string {
  return COUNTRY_NAMES[code.toUpperCase()] ?? code;
}

export function facetValueLabel(facet: FacetName, value: string): string {
  switch (facet) {
    case "levels":
      return LEVEL_LABELS[value as EducationLevel] ?? value;
    case "studyCountries":
      return countryName(value);
    case "disciplines":
      return value;
    case "awardTypes":
      return AWARD_TYPE_LABELS[value as AwardType] ?? value;
    case "effort":
      return EFFORT_LABELS[value as EffortLevel] ?? value;
    case "status":
      return STATUS_LABELS[value as ScholarshipStatus] ?? value;
  }
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** Formats a stored `YYYY-MM-DD` without letting the local zone shift the day. */
export function formatDate(value: string): string {
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? value : dateFormat.format(parsed);
}

function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(amount)} ${currency}`;
  }
}

/** `5,000 EUR`, `5,000–9,000 EUR`, `5,000+ EUR` or `up to 9,000 EUR`. */
export function formatAmountRange(
  min: number | null,
  max: number | null,
  currency: string | null,
): string {
  const money = (amount: number) =>
    currency
      ? formatMoney(amount, currency)
      : new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(amount);

  if (min !== null && max !== null) {
    return min === max ? money(min) : `${money(min)}–${money(max)}`;
  }
  if (min !== null) return `${money(min)}+`;
  if (max !== null) return `up to ${money(max)}`;
  return currency ?? "";
}
