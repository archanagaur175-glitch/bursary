/**
 * Country normaliser.
 *
 * The caller supplies the reference rows, so this module never carries a second
 * copy of the ISO 3166 list. A country is matched by its two- or three-letter
 * code, its exact name, or an order-insensitive token set (`Korea, Republic of`
 * and `Republic of Korea` are the same country). A handful of common short
 * forms such as `UK` and `USA` are resolved only when the reference list
 * contains the target code.
 */
import { addUnique, matchKey, tokenKey } from "./key.js";

export interface CountryRecord {
  code: string;
  name: string;
  alpha3?: string | null;
}

export interface CountryIndex {
  /** Normalised key -> ISO alpha-2 code, or null when the key is ambiguous. */
  lookup: Map<string, string | null>;
}

const SHORT_FORMS: Record<string, string> = {
  uk: "GB",
  "u k": "GB",
  "united kingdom": "GB",
  britain: "GB",
  "great britain": "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  usa: "US",
  "u s": "US",
  "u s a": "US",
  "united states": "US",
  america: "US",
  "south korea": "KR",
  "north korea": "KP",
  russia: "RU",
  vietnam: "VN",
  "czech republic": "CZ",
  turkey: "TR",
  "ivory coast": "CI",
  uae: "AE",
  "hong kong": "HK",
  taiwan: "TW",
  bolivia: "BO",
  venezuela: "VE",
  iran: "IR",
  syria: "SY",
  laos: "LA",
  moldova: "MD",
  tanzania: "TZ",
  "north macedonia": "MK",
};

export function buildCountryIndex(countries: readonly CountryRecord[]): CountryIndex {
  const lookup = new Map<string, string | null>();

  for (const country of countries) {
    const code = country.code.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) {
      throw new Error(`Country code must be ISO alpha-2: ${country.code}`);
    }
    addUnique(lookup, code.toLowerCase(), code);
    if (country.alpha3) addUnique(lookup, country.alpha3.toLowerCase(), code);
    addUnique(lookup, matchKey(country.name), code);
    addUnique(lookup, tokenKey(country.name), code);
  }

  return { lookup };
}

export function normalizeCountry(
  raw: string | null | undefined,
  index: CountryIndex,
): string | null {
  if (!raw) return null;
  const text = raw.trim();
  if (text.length === 0) return null;

  for (const key of [matchKey(text), tokenKey(text)]) {
    const hit = index.lookup.get(key);
    if (hit) return hit;
  }

  const shortForm = SHORT_FORMS[matchKey(text)];
  return shortForm ? (index.lookup.get(shortForm.toLowerCase()) ?? null) : null;
}
