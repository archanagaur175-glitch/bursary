/**
 * Institution normaliser.
 *
 * Matches an institution name to a ROR id using the reference rows the caller
 * supplies. A leading `The` is ignored, the word order may differ, and a name
 * that fits two records stays unresolved instead of picking one.
 */
import { addUnique, matchKey, tokenKey } from "./key.js";

export interface InstitutionRecord {
  ror_id: string;
  name: string;
  country_code?: string | null;
}

export interface InstitutionIndex {
  lookup: Map<string, string | null>;
}

export function buildInstitutionIndex(
  institutions: readonly InstitutionRecord[],
): InstitutionIndex {
  const lookup = new Map<string, string | null>();

  for (const institution of institutions) {
    const id = institution.ror_id.trim();
    if (!/^https:\/\/ror\.org\/[a-z0-9]+$/i.test(id)) {
      throw new Error(`Institution id must be a ROR URL: ${institution.ror_id}`);
    }
    addUnique(lookup, matchKey(institution.name), id);
    addUnique(lookup, tokenKey(institution.name), id);
  }

  return { lookup };
}

export function normalizeInstitution(
  raw: string | null | undefined,
  index: InstitutionIndex,
): string | null {
  if (!raw) return null;
  const text = raw.trim();
  if (text.length === 0) return null;

  for (const key of [matchKey(text), tokenKey(text)]) {
    const hit = index.lookup.get(key);
    if (hit) return hit;
  }

  return null;
}
