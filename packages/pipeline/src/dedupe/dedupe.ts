/**
 * Duplicate screening.
 *
 * An exact canonical URL or an identical fingerprint is a safe duplicate: the
 * same page or the same award identity. A near title is only a review signal,
 * so it produces a `duplicate` review item for an admin instead of a merge.
 * The function is pure and order-preserving; ties go to the first candidate.
 */
import { reviewItemSchema, type ReviewItem } from "@bursary/schema";

import { canonicalUrl, fingerprintOf } from "./canonical.js";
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

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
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
  const sameIdentity = existing.find((entry) => fingerprintOf(entry) === candidateFingerprint);
  if (sameIdentity) {
    return {
      kind: "duplicate",
      reason: "fingerprint",
      matched: sameIdentity,
      similarity: 1,
      reviewItem: null,
    };
  }

  const label = (entry: DedupeIdentity): string => `${entry.title} ${entry.provider_name}`;
  let best: DedupeIdentity | null = null;
  let bestSimilarity = 0;

  for (const entry of existing) {
    const similarity = trigramSimilarity(label(candidate), label(entry));
    if (similarity > bestSimilarity) {
      best = entry;
      bestSimilarity = similarity;
    }
  }

  if (best && bestSimilarity >= duplicateThreshold) {
    return {
      kind: "duplicate",
      reason: "trigram",
      matched: best,
      similarity: round(bestSimilarity),
      reviewItem: null,
    };
  }

  if (best && bestSimilarity >= reviewThreshold) {
    return {
      kind: "review",
      reason: "trigram",
      matched: best,
      similarity: round(bestSimilarity),
      reviewItem: reviewItemFor(candidate, best, bestSimilarity, options.sourceSlug ?? null),
    };
  }

  return { kind: "new", reason: null, matched: null, similarity: null, reviewItem: null };
}
