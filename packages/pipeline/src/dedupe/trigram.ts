/**
 * Trigram similarity for near-duplicate titles.
 *
 * This is a Jaccard index over padded trigram sets, the same shape as
 * Postgres `pg_trgm`'s `similarity()` but computed locally so unit tests need
 * no database. It is a screening signal, not proof: a match in the review band
 * becomes a review-queue item rather than an automatic merge.
 */
import { normalizeFingerprintText } from "./canonical.js";

export function trigrams(value: string): Set<string> {
  const text = `  ${normalizeFingerprintText(value)} `;
  const set = new Set<string>();
  for (let index = 0; index + 3 <= text.length; index += 1) {
    set.add(text.slice(index, index + 3));
  }
  return set;
}

export function trigramSimilarity(left: string, right: string): number {
  const a = trigrams(left);
  const b = trigrams(right);
  if (a.size === 0 || b.size === 0) return 0;

  let shared = 0;
  for (const trigram of a) {
    if (b.has(trigram)) shared += 1;
  }

  const union = a.size + b.size - shared;
  return union === 0 ? 0 : shared / union;
}
