/**
 * Duplicate screening.
 *
 * An exact canonical URL or an identical fingerprint is a safe duplicate: the
 * same page or the same award identity. A title comparison is only meaningful
 * inside one provider, because two universities may name different awards
 * identically; a canonical URL still merges across providers (CR-17).
 * A near title is only a review signal, so it produces a `duplicate` review
 * item for an admin instead of a merge. The function is pure and
 * order-preserving; ties go to the first candidate.
 */
import { reviewItemSchema, type ReviewItem } from "@bursary/schema";

import { canonicalUrl, fingerprintOf, normalizeFingerprintText } from "./canonical.js";
import { trigramSimilarity } from "./trigram.js";

export interface DedupeIdentity {
  /** Stable slug or id used when naming the match in a review item. */
  slug: string;
  title: string;
  provider_name: string;
  provider_country: string;
  source_url: string;
}

export type DedupeKind = "duplicate" | "review" | "new";
export type DedupeReason = "canonical_url" | "fingerprint" | "trigram" | null;

export interface DedupeOptions {
  /** At or above this similarity the record is treated as a duplicate. */
  duplicateThreshold?: number;
  /** At or above this similarity, and below the duplicate threshold, queue a review. */
  reviewThreshold?: number;
  /** Optional registry slug recorded with the review item. */
  sourceSlug?: string | null;
}

export interface DedupeResult {
  kind: DedupeKind;
  reason: DedupeReason;
  matched: DedupeIdentity | null;
  similarity: number | null;
  reviewItem: ReviewItem | null;
}

const DEFAULT_DUPLICATE_THRESHOLD = 0.9;
const DEFAULT_REVIEW_THRESHOLD = 0.55;

/**
 * Words that describe the kind of award rather than which award it is.
 *
 * "The Garden Scholarship" and "The Glenmore Postgraduate Scholarship" share
 * "scholarship" and the provider name; scoring those words turned eleven
 * distinct Edinburgh awards into review items. Similarity is computed over the
 * remaining words only, sorted so word order does not matter (D056).
 */
const GENERIC_TITLE_WORDS = new Set([
  "a",
  "an",
  "and",
  "at",
  "award",
  "awards",
  "for",
  "funding",
  "in",
  "of",
  "on",
  "or",
  "postgraduate",
  "postgraduates",
  "scholarship",
  "scholarships",
  "student",
  "students",
  "the",
  "to",
  "undergraduate",
  "university",
  "universities",
  "with",
  "edinburgh",
]);

/** Lower-case distinguishing title words, sorted; the full title if none remain. */
export function distinctiveTitle(title: string): string {
  return distinctiveWords(title).sort().join(" ");
}

function distinctiveWords(title: string): string[] {
  const words = normalizeFingerprintText(title).split(" ").filter(Boolean);
  const kept = words.filter((word) => !GENERIC_TITLE_WORDS.has(word));
  return kept.length > 0 ? kept : words;
}

function tokenJaccard(left: string[], right: string[]): number {
  const a = new Set(left);
  const b = new Set(right);
  let shared = 0;
  for (const word of a) {
    if (b.has(word)) shared += 1;
  }
  const union = a.size + b.size - shared;
  return union === 0 ? 0 : shared / union;
}

/**
 * Review-band similarity: how much the distinguishing words agree, either as
 * trigrams of the sorted words or as a word Jaccard. Taking the stronger of the
 * two keeps a one-word change inside a long title in the review band.
 */
function distinctiveSimilarity(leftTitle: string, rightTitle: string): number {
  const left = distinctiveWords(leftTitle);
  const right = distinctiveWords(rightTitle);
  return Math.max(
    trigramSimilarity(distinctiveTitle(leftTitle), distinctiveTitle(rightTitle)),
    tokenJaccard(left, right),
  );
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** Two spellings of one provider name are the same provider (CR-17). */
function sameProvider(left: DedupeIdentity, right: DedupeIdentity): boolean {
  return (
    normalizeFingerprintText(left.provider_name) === normalizeFingerprintText(right.provider_name)
  );
}

function reviewItemFor(
  candidate: DedupeIdentity,
  matched: DedupeIdentity,
  similarity: number,
  sourceSlug: string | null,
): ReviewItem {
  return reviewItemSchema.parse({
    reason: "duplicate",
    status: "pending",
    scholarship_slug: matched.slug,
    source_slug: sourceSlug,
    notes: `Trigram similarity ${round(similarity)} to ${matched.slug}; confirm before merging.`,
    payload: {
      candidate_url: canonicalUrl(candidate.source_url),
      candidate_title: candidate.title,
      matched_url: canonicalUrl(matched.source_url),
      matched_slug: matched.slug,
      similarity: round(similarity),
    },
  });
}

export function dedupeCandidate(
  candidate: DedupeIdentity,
  existing: readonly DedupeIdentity[],
  options: DedupeOptions = {},
): DedupeResult {
  const duplicateThreshold = options.duplicateThreshold ?? DEFAULT_DUPLICATE_THRESHOLD;
  const reviewThreshold = options.reviewThreshold ?? DEFAULT_REVIEW_THRESHOLD;
  if (duplicateThreshold <= reviewThreshold || reviewThreshold <= 0 || duplicateThreshold > 1) {
    throw new Error("Dedupe thresholds must satisfy 0 < review < duplicate <= 1");
  }

  const candidateCanonical = canonicalUrl(candidate.source_url);
  if (candidateCanonical) {
    const seen = existing.find((entry) => canonicalUrl(entry.source_url) === candidateCanonical);
    if (seen) {
      return {
        kind: "duplicate",
        reason: "canonical_url",
        matched: seen,
        similarity: 1,
        reviewItem: null,
      };
    }
  }

  const candidateFingerprint = fingerprintOf(candidate);
  const sameIdentity = existing.find(
    (entry) => sameProvider(entry, candidate) && fingerprintOf(entry) === candidateFingerprint,
  );
  if (sameIdentity) {
    return {
      kind: "duplicate",
      reason: "fingerprint",
      matched: sameIdentity,
      similarity: 1,
      reviewItem: null,
    };
  }

  let bestDuplicate: DedupeIdentity | null = null;
  let bestDuplicateScore = 0;
  let bestReview: DedupeIdentity | null = null;
  let bestReviewScore = 0;

  for (const entry of existing) {
    if (!sameProvider(entry, candidate)) continue;

    const fullTitle = trigramSimilarity(candidate.title, entry.title);
    if (fullTitle > bestDuplicateScore) {
      bestDuplicate = entry;
      bestDuplicateScore = fullTitle;
    }

    const reviewScore = distinctiveSimilarity(candidate.title, entry.title);
    if (reviewScore > bestReviewScore) {
      bestReview = entry;
      bestReviewScore = reviewScore;
    }
  }

  if (bestDuplicate && bestDuplicateScore >= duplicateThreshold) {
    return {
      kind: "duplicate",
      reason: "trigram",
      matched: bestDuplicate,
      similarity: round(bestDuplicateScore),
      reviewItem: null,
    };
  }

  if (bestReview && bestReviewScore >= reviewThreshold) {
    return {
      kind: "review",
      reason: "trigram",
      matched: bestReview,
      similarity: round(bestReviewScore),
      reviewItem: reviewItemFor(candidate, bestReview, bestReviewScore, options.sourceSlug ?? null),
    };
  }

  return { kind: "new", reason: null, matched: null, similarity: null, reviewItem: null };
}
