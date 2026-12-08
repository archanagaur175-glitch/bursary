/**
 * Deterministic text normalisation shared by the pipeline.
 *
 * Every helper is pure: it takes the words a page used and returns a canonical
 * identifier or null. It never guesses, never fills a default, and never calls
 * the network. Callers supply the reference rows (countries, institutions,
 * disciplines) so the same code works against the seed files or Postgres.
 */

/** Lower-case, strip diacritics, turn punctuation into single spaces. */
export function matchKey(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the /, "")
    .replace(/\s+/g, " ");
}

/** Order-insensitive key, so `Korea, Republic of` matches `Republic of Korea`. */
export function tokenKey(raw: string): string {
  return matchKey(raw).split(" ").filter(Boolean).sort().join(" ");
}

/** Add a key to a lookup and mark collisions as ambiguous (null). */
export function addUnique(
  index: Map<string, string | null>,
  key: string,
  value: string,
): void {
  if (key.length === 0) return;
  const existing = index.get(key);
  if (existing === undefined) {
    index.set(key, value);
    return;
  }
  if (existing !== value) index.set(key, null);
}
