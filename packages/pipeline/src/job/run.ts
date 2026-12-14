/**
 * The scheduled pipeline run: registry → crawl → verify/dedupe → persist →
 * rollover.
 *
 * Each approved source's entry page is crawled with its stored validators,
 * classified and recorded in `source_documents`. A fetched body goes through
 * `runEndToEnd` with the configured extractor; accepted records, verification
 * events and review items are written to Postgres. Rollover then walks the live
 * catalogue. The runs overlap on one page today (the entry page) and the
 * extractor boundary is still `MockExtractor`, so a real run honestly records
 * documents with zero candidates until a real extractor exists.
 */
import { isNull } from "drizzle-orm";

import { scholarships } from "@bursary/db";
import type { DedupeIdentity } from "../dedupe/dedupe.js";

import { crawlSource } from "../crawl.js";
import { runEndToEnd } from "../e2e/run.js";
import { classifyCrawl, loadDocumentState, upsertSourceDocument } from "./documents.js";
import { unreachableEvent, writeVerificationEvent } from "./events.js";
import { rolloverCatalogue } from "./rollover.js";
import { upsertRegistry } from "./sources.js";
import type {
  CrawledDocumentSummary,
  PipelineDatabase,
  PipelineJobOptions,
  PipelineJobResult,
  PipelineJobSummary,
} from "./types.js";
import { writeAcceptedScholarship, writeReviewItem } from "./write.js";

interface CatalogueEntry extends DedupeIdentity {
  id: string;
}

async function loadCatalogue(db: PipelineDatabase): Promise<CatalogueEntry[]> {
  return db
    .select({
      id: scholarships.id,
      slug: scholarships.slug,
      title: scholarships.title,
      provider_name: scholarships.provider_name,
      provider_country: scholarships.provider_country,
      source_url: scholarships.source_url,
    })
    .from(scholarships)
    .where(isNull(scholarships.deleted_at));
}

function emptySummary(sourceCount: number): PipelineJobSummary {
  return {
    sources: sourceCount,
    crawled: 0,
    parsed: 0,
    unchanged: 0,
    skipped: 0,
    failed: 0,
    candidates: 0,
    accepted: 0,
    duplicates: 0,
    reviews: 0,
    rejected: 0,
    reviewItems: 0,
    cycles: 0,
    rolloverChanges: 0,
    rolloverCycles: 0,
  };
}

export async function runPipelineJob(options: PipelineJobOptions): Promise<PipelineJobResult> {
  const { db } = options;
  const clock = options.now ?? (() => new Date());
  const current = clock();
  const checkedAt = current.toISOString();
  const today = options.today ?? checkedAt.slice(0, 10);

  const registered = await upsertRegistry(db, options.registry, current);
  const catalogue = await loadCatalogue(db);
  const existing: DedupeIdentity[] = [...catalogue];
  const idBySlug = new Map(catalogue.map((row) => [row.slug, row.id]));
  const summary = emptySummary(registered.size);
  const documents: CrawledDocumentSummary[] = [];

  for (const source of options.registry) {
    if (!source.enabled || source.approval_status !== "approved") continue;
    const sourceRow = registered.get(source.slug);
    if (!sourceRow) continue;
    const sourceId = sourceRow.id;

    const previous = await loadDocumentState(db, sourceId, source.base_url);
    const outcome = await crawlSource({
      source,
      url: source.base_url,
      previousState: previous ?? null,
      fetchImpl: options.fetchImpl,
      sleep: options.sleep,
      now: () => current.getTime(),
    });

    const classification = classifyCrawl(outcome);
    await upsertSourceDocument({ db, sourceId, outcome, classification });

    summary.crawled += 1;
    summary[classification.outcome] += 1;
    documents.push({
      source: source.slug,
      url: outcome.url,
      outcome: classification.outcome,
      status: outcome.status,
      contentHash: outcome.contentHash,
      error: classification.error,
    });

    if (classification.outcome === "parsed" && outcome.body !== null) {
      const result = await runEndToEnd({
        extractor: options.extractor,
        documents: [
          {
            url: outcome.url,
            body: outcome.body,
            fetchedAt: (outcome.fetchedAt ?? checkedAt).slice(0, 10),
            httpStatus: outcome.status,
            contentHash: outcome.contentHash,
          },
        ],
        sourceSlug: source.slug,
        checkedAt,
        today,
        existing,
      });

      for (const candidate of result.documents.flatMap((document) => document.results)) {
        summary.candidates += 1;

        if (candidate.outcome === "accepted") {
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
            checkedAt: current,
            contentHash: outcome.contentHash,
          });
          summary.accepted += 1;
          summary.cycles += written.cycles;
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
        } else {
          if (candidate.outcome === "duplicate") summary.duplicates += 1;
          else if (candidate.outcome === "review") summary.reviews += 1;
          else summary.rejected += 1;

          await writeVerificationEvent({
            db,
            event: candidate.event,
            sourceId,
            scholarshipId: null,
          });
        }
      }

      for (const item of result.reviewItems) {
        const itemSourceId =
          item.source_slug === null ? null : (registered.get(item.source_slug)?.id ?? null);
        const scholarshipId =
          item.scholarship_slug === null ? null : (idBySlug.get(item.scholarship_slug) ?? null);
        const written = await writeReviewItem({
          db,
          item,
          sourceId: itemSourceId,
          scholarshipId,
        });
        if (written.inserted) summary.reviewItems += 1;
      }
    } else if (classification.outcome === "failed" || classification.outcome === "skipped") {
      await writeVerificationEvent({
        db,
        event: unreachableEvent({
          sourceSlug: source.slug,
          checkedAt,
          httpStatus: outcome.status,
          contentHash: outcome.contentHash,
          notes: classification.error,
        }),
        sourceId,
        scholarshipId: null,
      });
    }
  }

  const rollover = await rolloverCatalogue(db, today, current);
  summary.rolloverChanges = rollover.changes;
  summary.rolloverCycles = rollover.cycles;

  return { asOf: today, summary, documents };
}
