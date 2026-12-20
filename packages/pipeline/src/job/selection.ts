/**
 * Which approved sources one job run may crawl.
 *
 * A large registry is split across jobs so each run stays inside its time
 * budget while every host keeps its own rate limit and robots checks. Selection
 * is pure and deterministic: approved sources are sorted by slug, an optional
 * `--source` filter narrows them, and an optional `--shard i/n` keeps every
 * n-th source (1-based index) so shards never overlap.
 */
import type { SourceDefinition } from "@bursary/schema";

export interface CrawlShard {
  /** 1-based shard number. */
  index: number;
  /** Total number of shards. */
  count: number;
}

export interface CrawlSelection {
  sourceSlugs?: readonly string[];
  shard?: CrawlShard | null;
}

/** True when the zero-based position belongs to the 1-based shard. */
export function sourceInShard(position: number, shard: CrawlShard): boolean {
  return position % shard.count === shard.index - 1;
}

export function approvedSources(
  registry: readonly SourceDefinition[],
): SourceDefinition[] {
  return registry
    .filter((source) => source.enabled && source.approval_status === "approved")
    .slice()
    .sort((left, right) => left.slug.localeCompare(right.slug));
}

/**
 * The approved sources this run should crawl. A requested slug that is not
 * approved yields no source rather than being crawled anyway; the command
 * rejects such a request before the run starts.
 */
export function selectCrawlSources(
  registry: readonly SourceDefinition[],
  selection: CrawlSelection = {},
): SourceDefinition[] {
  const approved = approvedSources(registry);
  const wanted =
    selection.sourceSlugs && selection.sourceSlugs.length > 0
      ? new Set(selection.sourceSlugs)
      : null;
  const filtered = wanted === null ? approved : approved.filter((source) => wanted.has(source.slug));
  if (!selection.shard) return filtered;
  return filtered.filter((_, position) => sourceInShard(position, selection.shard!));
}

/** Requested slugs that are unknown, disabled or not approved. */
export function unavailableSourceSlugs(
  registry: readonly SourceDefinition[],
  requested: readonly string[],
): string[] {
  const available = new Set(approvedSources(registry).map((source) => source.slug));
  return requested.filter((slug) => !available.has(slug));
}
