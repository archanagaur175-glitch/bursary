/**
 * One-document crawl.
 *
 * `crawlSource` checks approval, fetches and applies robots.txt, spaces requests
 * per host, sends stored validators and records the content hash. Discovery of
 * the individual scholarship pages is P1-T09/T15; this task proves the fetching
 * contract on a source's entry page.
 */
import type { SourceDefinition } from "@bursary/schema";
import { fileURLToPath } from "node:url";

import { createHostRateLimiter, fetchDocument, fetchRobots } from "./fetch/document.js";
import { isPathAllowed, type RobotsRules } from "./fetch/robots.js";
import { loadCrawlState, saveCrawlState, type DocumentState } from "./fetch/state.js";

/** `packages/pipeline/var/crawl-state.json`; the directory is git-ignored. */
export const DEFAULT_CRAWL_STATE_PATH = fileURLToPath(
  new URL("../var/crawl-state.json", import.meta.url),
);

export class CrawlRefusedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CrawlRefusedError";
  }
}

export interface CrawlOptions {
  source: SourceDefinition;
  /** Local JSON state file; omitted when the database holds crawl state. */
  statePath?: string;
  /**
   * Stored validators from `source_documents`. When provided (even as `null`),
   * no local state file is read or written.
   */
  previousState?: DocumentState | null;
  url?: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

export interface CrawlOutcome {
  source: string;
  url: string;
  robots: {
    fetched: boolean;
    allowed: boolean;
    crawlDelayMs: number | null;
    notes: string;
  };
  status: number | null;
  notModified: boolean;
  contentHash: string | null;
  etag: string | null;
  lastModified: string | null;
  fetchedAt: string | null;
  /** Raw body when the response carried one; null on 304, robots refusal or failure. */
  body: string | null;
  error: string | null;
}

export async function crawlSource(options: CrawlOptions): Promise<CrawlOutcome> {
  const { source, url = source.base_url } = options;
  if (!source.enabled || source.approval_status !== "approved") {
    throw new CrawlRefusedError(`${source.slug} is not enabled and approved; refusing to crawl it`);
  }

  const now = options.now ?? Date.now;
  const wait = createHostRateLimiter({ now, sleep: options.sleep });
  const persistState = options.statePath !== undefined && options.previousState === undefined;
  const state = persistState && options.statePath ? await loadCrawlState(options.statePath) : {};
  const previous =
    options.previousState !== undefined ? (options.previousState ?? undefined) : state[url];

  let robots: RobotsRules;
  try {
    robots = await fetchRobots(source.base_url, {
      userAgent: source.user_agent,
      rateLimitMs: source.rate_limit_ms,
      wait,
      fetchImpl: options.fetchImpl,
    });
  } catch (error) {
    return failed(source, url, error);
  }

  const target = new URL(url);
  const allowed = isPathAllowed(robots, `${target.pathname}${target.search}`);
  if (!allowed) {
    return {
      source: source.slug,
      url,
      robots: {
        fetched: robots.fetched,
        allowed: false,
        crawlDelayMs: robots.crawlDelayMs,
        notes: robots.notes,
      },
      status: null,
      notModified: false,
      contentHash: null,
      etag: null,
      lastModified: null,
      fetchedAt: null,
      body: null,
      error: "robots.txt disallows this path",
    };
  }

  try {
    const document = await fetchDocument(url, {
      userAgent: source.user_agent,
      rateLimitMs: Math.max(source.rate_limit_ms, robots.crawlDelayMs ?? 0),
      etag: previous?.etag,
      lastModified: previous?.lastModified,
      wait,
      fetchImpl: options.fetchImpl,
      now,
    });

    const contentHash = document.notModified
      ? (previous?.contentHash ?? null)
      : document.contentHash;

    if (persistState && options.statePath) {
      if (document.notModified && previous) {
        state[url] = {
          ...previous,
          etag: document.etag,
          lastModified: document.lastModified,
          httpStatus: document.status,
          fetchedAt: document.fetchedAt,
        };
        await saveCrawlState(options.statePath, state);
      } else if (document.contentHash) {
        state[url] = {
          url,
          etag: document.etag,
          lastModified: document.lastModified,
          contentHash: document.contentHash,
          httpStatus: document.status,
          fetchedAt: document.fetchedAt,
        };
        await saveCrawlState(options.statePath, state);
      }
    }

    return {
      source: source.slug,
      url,
      robots: {
        fetched: robots.fetched,
        allowed: true,
        crawlDelayMs: robots.crawlDelayMs,
        notes: robots.notes,
      },
      status: document.status,
      notModified: document.notModified,
      contentHash,
      etag: document.etag,
      lastModified: document.lastModified,
      fetchedAt: document.fetchedAt,
      body: document.body,
      error: null,
    };
  } catch (error) {
    return failed(source, url, error, robots);
  }
}

function failed(
  source: SourceDefinition,
  url: string,
  error: unknown,
  robots?: RobotsRules,
): CrawlOutcome {
  return {
    source: source.slug,
    url,
    robots: {
      fetched: robots?.fetched ?? false,
      allowed: true,
      crawlDelayMs: robots?.crawlDelayMs ?? null,
      notes: robots?.notes ?? "not checked",
    },
    status: null,
    notModified: false,
    contentHash: null,
    etag: null,
    lastModified: null,
    fetchedAt: null,
    body: null,
    error: error instanceof Error ? error.message : String(error),
  };
}

export function formatCrawlOutcome(outcome: CrawlOutcome): string {
  const lines: string[] = [];
  lines.push(`Source:  ${outcome.source}`);
  lines.push(`URL:     ${outcome.url}`);
  lines.push(
    `robots:  ${outcome.robots.allowed ? "allowed" : "blocked"} (${outcome.robots.notes}` +
      `${outcome.robots.crawlDelayMs === null ? "" : `; ${outcome.robots.crawlDelayMs} ms delay`})`,
  );
  lines.push(
    `HTTP:    ${outcome.status ?? "no response"}${outcome.notModified ? " (not modified)" : ""}`,
  );
  if (outcome.contentHash) lines.push(`sha256:  ${outcome.contentHash}`);
  if (outcome.etag) lines.push(`etag:    ${outcome.etag}`);
  if (outcome.fetchedAt) lines.push(`fetched: ${outcome.fetchedAt}`);
  if (outcome.error) lines.push(`error:   ${outcome.error}`);
  return lines.join("\n");
}
