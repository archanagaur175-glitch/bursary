/**
 * The scheduled pipeline run: registry → crawl (entry page + discovered
 * pages) → verify/dedupe → persist → rollover.
 *
 * Each approved source is crawled breadth-first from its entry page with one
 * shared per-host limiter and one cached robots lookup per origin. Every page's
 * validators, hash and outcome live in `source_documents` under its own URL. A
 * fetched body goes through `runEndToEnd` with the configured extractor; an
 * extractor that implements `discover` contributes same-host funding links up
 * to eight levels deep, capped at 2,000 pages per source per run. A large
 * registry can be split across jobs with `sourceSlugs`/`shard`; each run still
 * uses one limiter and one robots cache per origin. Rollover then walks the live
 * catalogue.
 */
import { isNull } from "drizzle-orm";

import { scholarships } from "@bursary/db";

import { crawlSource } from "../crawl.js";
import type { DedupeIdentity } from "../dedupe/dedupe.js";
import { runEndToEnd } from "../e2e/run.js";
import { createHostRateLimiter, fetchRobots } from "../fetch/document.js";
import type { RobotsRules } from "../fetch/robots.js";
import { applyTally, persistCandidates } from "./candidates.js";
import { classifyCrawl, loadDocumentState, upsertSourceDocument } from "./documents.js";
import { unreachableEvent, writeVerificationEvent } from "./events.js";
import { rolloverCatalogue } from "./rollover.js";
import { selectCrawlSources } from "./selection.js";
import { upsertRegistry } from "./sources.js";
import type {
  CrawledDocumentSummary,
  PipelineDatabase,
  PipelineJobOptions,
  PipelineJobResult,
  PipelineJobSummary,
} from "./types.js";

/** Discovery limits per source per run; depth 0 is the entry page. */
export const MAX_DISCOVERY_DEPTH = 8;
export const MAX_DISCOVERY_PAGES = 2_000;

interface CatalogueEntry extends DedupeIdentity {
  id: string;
}

interface QueueEntry {
  url: string;
  depth: number;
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
    sourcesSelected: 0,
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
  const sourceIds = new Map(
    [...registered.entries()].map(([slug, row]) => [slug, row.id] as const),
  );
  const catalogue = await loadCatalogue(db);
  const existing: DedupeIdentity[] = [...catalogue];
  const idBySlug = new Map(catalogue.map((row) => [row.slug, row.id]));
  const summary = emptySummary(registered.size);
  const documents: CrawledDocumentSummary[] = [];
  const wait = createHostRateLimiter({ now: () => current.getTime(), sleep: options.sleep });
  const shard = options.shard ?? null;
  const selected = selectCrawlSources(options.registry, {
    sourceSlugs: options.sourceSlugs,
    shard,
  });
  const maxPages = options.maxPages ?? MAX_DISCOVERY_PAGES;
  const maxDepth = options.maxDepth ?? MAX_DISCOVERY_DEPTH;
  summary.sourcesSelected = selected.length;

  for (const source of selected) {
    const sourceRow = registered.get(source.slug);
    if (!sourceRow) continue;
    const sourceId = sourceRow.id;

    const robotsCache = new Map<string, Promise<RobotsRules>>();
    const robotsFor = (target: URL): Promise<RobotsRules> => {
      const origin = target.origin;
      let pending = robotsCache.get(origin);
      if (!pending) {
        pending = fetchRobots(origin, {
          userAgent: source.user_agent,
          rateLimitMs: source.rate_limit_ms,
          wait,
          fetchImpl: options.fetchImpl,
        });
        robotsCache.set(origin, pending);
      }
      return pending;
    };

    const queue: QueueEntry[] = [{ url: source.base_url, depth: 0 }];
    const visited = new Set<string>();
    let crawledForSource = 0;

    while (queue.length > 0 && crawledForSource < maxPages) {
      const next = queue.shift();
      if (!next || visited.has(next.url)) continue;
      visited.add(next.url);
      crawledForSource += 1;

      const previous = await loadDocumentState(db, sourceId, next.url);
      const outcome = await crawlSource({
        source,
        url: next.url,
        previousState: previous ?? null,
        fetchImpl: options.fetchImpl,
        sleep: options.sleep,
        now: () => current.getTime(),
        wait,
        robotsFor,
      });

      const classification = classifyCrawl(outcome);
      await upsertSourceDocument({ db, sourceId, outcome, classification });

      summary.crawled += 1;
      summary[classification.outcome] += 1;
      documents.push({
        source: source.slug,
        url: outcome.finalUrl,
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
              url: outcome.finalUrl,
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

        const tally = await persistCandidates({
          db,
          sourceId,
          result,
          existing,
          idBySlug,
          sourceIds,
          checkedAt: current,
          contentHash: outcome.contentHash,
        });
        applyTally(summary, tally);

        if (options.extractor.discover && next.depth < maxDepth) {
          const links = options.extractor.discover({
            url: outcome.finalUrl,
            body: outcome.body,
          });
          for (const link of links) {
            if (visited.has(link)) continue;
            queue.push({ url: link, depth: next.depth + 1 });
          }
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
  }

  const rollover = await rolloverCatalogue(db, today, current);
  summary.rolloverChanges = rollover.changes;
  summary.rolloverCycles = rollover.cycles;

  return { asOf: today, summary, documents, shard };
}
