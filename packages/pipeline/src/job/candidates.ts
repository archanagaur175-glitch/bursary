/**
 * Persisting one page's end-to-end results.
 *
 * `runEndToEnd` decides what a candidate is (accepted, duplicate, review or
 * rejected); this module is the only place those decisions reach Postgres. It
 * keeps the accepted record, its verification event, the review lead and the
 * catalogue identity the next page's dedupe compares against.
 */
import { canonicalUrl } from "../dedupe/canonical.js";
import type { DedupeIdentity } from "../dedupe/dedupe.js";
import type { EndToEndResult } from "../e2e/run.js";
import { writeVerificationEvent } from "./events.js";
import type { PipelineDatabase } from "./types.js";
import {
  CATALOGUE_MERGE_REASONS,
  writeAcceptedScholarship,
  writeCatalogueMerge,
  writeReviewItem,
  type CatalogueMergeReason,
} from "./write.js";

function mergeReason(value: string | null): CatalogueMergeReason | null {
  return value !== null && (CATALOGUE_MERGE_REASONS as readonly string[]).includes(value)
    ? (value as CatalogueMergeReason)
    : null;
}

export interface CandidateTally {
  candidates: number;
  accepted: number;
  duplicates: number;
  reviews: number;
  rejected: number;
  reviewItems: number;
  cycles: number;
}

export interface PersistCandidatesInput {
  db: PipelineDatabase;
  sourceId: string;
  result: EndToEndResult;
  /** Catalogue identities, extended as this page accepts records. */
  existing: DedupeIdentity[];
  idBySlug: Map<string, string>;
  /** Registry slug -> source row id, for a review item's own source. */
  sourceIds: ReadonlyMap<string, string>;
  checkedAt: Date;
  contentHash: string | null;
}

export async function persistCandidates(input: PersistCandidatesInput): Promise<CandidateTally> {
  const { db, sourceId, result, existing, idBySlug, sourceIds, checkedAt } = input;
  const tally: CandidateTally = {
    candidates: 0,
    accepted: 0,
    duplicates: 0,
    reviews: 0,
    rejected: 0,
    reviewItems: 0,
    cycles: 0,
  };

  for (const document of result.documents) {
    for (const candidate of document.results) {
      tally.candidates += 1;

      if (candidate.outcome !== "accepted") {
        if (candidate.outcome === "duplicate") {
          tally.duplicates += 1;
          // An automatic identity merge leaves an audit record naming the
          // published award and the evidence that matched it (CR-17).
          const reason = mergeReason(candidate.reason);
          const matchedId =
            candidate.matched_slug === null
              ? null
              : (idBySlug.get(candidate.matched_slug) ?? null);
          if (reason !== null && matchedId !== null) {
            const matched = existing.find((entry) => entry.slug === candidate.matched_slug);
            await writeCatalogueMerge({
              db,
              scholarshipId: matchedId,
              sourceId,
              candidateUrl: canonicalUrl(candidate.source_url) ?? candidate.source_url,
              candidateTitle: candidate.title,
              matchedUrl:
                matched === undefined
                  ? null
                  : (canonicalUrl(matched.source_url) ?? matched.source_url),
              reason,
              similarity: candidate.similarity,
              mergedAt: checkedAt,
            });
          }
        } else if (candidate.outcome === "review") tally.reviews += 1;
        else tally.rejected += 1;

        await writeVerificationEvent({
          db,
          event: candidate.event,
          sourceId,
          scholarshipId: null,
        });
        continue;
      }

      const record = candidate.record;
      const slug = candidate.slug;
      if (!record || !slug) {
        throw new Error("Accepted candidate is missing its record or slug");
      }

      const written = await writeAcceptedScholarship({
        db,
        sourceId,
        slug,
        record,
        confidence: candidate.confidence,
        cycles: candidate.cycles,
        checkedAt,
        contentHash: input.contentHash,
      });
      tally.accepted += 1;
      tally.cycles += written.cycles;
      idBySlug.set(slug, written.id);
      existing.push({
        slug,
        title: record.title,
        provider_name: record.provider_name,
        provider_country: record.provider_country,
        source_url: record.source_url,
      });
      await writeVerificationEvent({
        db,
        event: candidate.event,
        sourceId,
        scholarshipId: written.id,
      });
    }
  }

  for (const item of result.reviewItems) {
    const itemSourceId =
      item.source_slug === null ? sourceId : (sourceIds.get(item.source_slug) ?? null);
    const scholarshipId =
      item.scholarship_slug === null ? null : (idBySlug.get(item.scholarship_slug) ?? null);
    const written = await writeReviewItem({ db, item, sourceId: itemSourceId, scholarshipId });
    if (written.inserted) tally.reviewItems += 1;
  }

  return tally;
}

export function applyTally(
  summary: {
    candidates: number;
    accepted: number;
    duplicates: number;
    reviews: number;
    rejected: number;
    reviewItems: number;
    cycles: number;
  },
  tally: CandidateTally,
): void {
  summary.candidates += tally.candidates;
  summary.accepted += tally.accepted;
  summary.duplicates += tally.duplicates;
  summary.reviews += tally.reviews;
  summary.rejected += tally.rejected;
  summary.reviewItems += tally.reviewItems;
  summary.cycles += tally.cycles;
}
