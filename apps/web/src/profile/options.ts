/**
 * The finite choices the onboarding form offers.
 *
 * Disciplines are the eleven ISCED-F broad fields the seed and the filter use,
 * committed here so the browser needs no database read; `options.test.ts` fails
 * if they drift from `packages/db/seeds/disciplines.json`. Countries come from
 * the same generated ISO map as the filter facets (D037) and are sorted by code
 * unit, not `localeCompare`, so server and client render the same order.
 */
import { STUDY_LANGUAGES } from "@bursary/schema";

import { LANGUAGE_LABELS } from "../search/labels";
import { COUNTRY_NAMES } from "../search/country-names";

export const DISCIPLINE_OPTIONS = [
  "Generic programmes and qualifications",
  "Education",
  "Arts and humanities",
  "Social sciences, journalism and information",
  "Business, administration and law",
  "Natural sciences, mathematics and statistics",
  "Information and communication technologies",
  "Engineering, manufacturing and construction",
  "Agriculture, forestry, fisheries and veterinary",
  "Health and welfare",
  "Services",
] as const;

export interface CountryOption {
  readonly code: string;
  readonly name: string;
}

export const COUNTRY_OPTIONS: readonly CountryOption[] = Object.entries(COUNTRY_NAMES)
  .map(([code, name]) => ({ code, name }))
  .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

export interface LanguageOption {
  readonly code: string;
  readonly label: string;
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = STUDY_LANGUAGES.map((code) => ({
  code,
  label: LANGUAGE_LABELS[code],
}));
