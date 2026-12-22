/**
 * One-document crawl.
 *
 * `crawlSource` checks approval, fetches and applies robots.txt, spaces requests
 * per host, sends stored validators and records the content hash. A run that
 * follows discovered links passes one shared limiter and one cached robots
 * lookup. Redirects are followed manually so robots.txt is checked for every
 * hop's target before that URL is requested (D070).
 */
import type { SourceDefinition } from "@bursary/schema";
import { fileURLToPath } from "node:url";

import {
  createHostRateLimiter,
  fetchDocument,
  fetchRobots,
  type FetchedDocument,
  type HostWait,
} from "./fetch/document.js";
import { isPathAllowed, type RobotsRules } from "./fetch/robots.js";
import { loadCrawlState, saveCrawlState, type DocumentState } from "./fetch/state.js";

/** `packages/pipeline/var/crawl-state.json`; the directory is git-ignored. */
export const DEFAULT_CRAWL_STATE_PATH = fileURLToPath(
  new URL("../var/crawl-state.json", import.meta.url),
);

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 5;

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
  /**
   * Shared per-host limiter. A multi-page run passes one instance so every
   * request waits behind the previous one instead of each page starting fresh.
   */
  wait?: HostWait;
  /**
   * Cached `robots.txt` lookup for a URL's origin. A redirected response is
   * checked against the robots of the host that actually served it.
   */
  robotsFor?: (url: URL) => Promise<RobotsRules>;
}

export interface CrawlOutcome {
  source: string;
  /** Requested URL. */
  url: string;
  /** URL that served the body after redirects; equal to `url` without one. */
  finalUrl: string;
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
  const wait = options.wait ?? createHostRateLimiter({ now, sleep: options.sleep });
  const robotsFor =
    options.robotsFor ??
    ((target: URL) =>
      fetchRobots(target.toString(), {
        userAgent: source.user_agent,
        rateLimitMs: source.rate_limit_ms,
        wait,
        fetchImpl: options.fetchImpl,
      }));
  const persistState = options.statePath !== undefined && options.previousState === undefined;
  const state = persistState && options.statePath ? await loadCrawlState(options.statePath) : {};
  const previous =
    options.previousState !== undefined ? (options.previousState ?? undefined) : state[url];

  let robots: RobotsRules;
  try {
    robots = await robotsFor(new URL(source.base_url));
  } catch (error) {
    return failed(source, url, error);
  }

  const target = new URL(url);
  const allowed = isPathAllowed(robots, `${target.pathname}${target.search}`);
  if (!allowed) {
    return {
      source: source.slug,
      url,
      finalUrl: url,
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
    let currentUrl = target;
    let currentRobots = robots;
    let redirects = 0;
    let document: FetchedDocument;

    for (;;) {
      document = await fetchDocument(currentUrl.toString(), {
        userAgent: source.user_agent,
        rateLimitMs: Math.max(source.rate_limit_ms, currentRobots.crawlDelayMs ?? 0),
        etag: redirects === 0 ? previous?.etag : null,
        lastModified: redirects === 0 ? previous?.lastModified : null,
        wait,
        fetchImpl: options.fetchImpl,
        now,
        redirect: "manual",
      });

      if (
        !document.location ||
        document.status === null ||
        !REDIRECT_STATUSES.has(document.status)
      ) {
        break;
      }
      if (redirects >= MAX_REDIRECTS) {
        return failed(
          source,
          url,
          new Error("Too many redirects"),
          currentRobots,
          currentUrl.toString(),
        );
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(document.location, currentUrl);
      } catch {
        return failed(
          source,
          url,
          new Error("Redirect Location is not a valid URL"),
          currentRobots,
          currentUrl.toString(),
        );
      }
      nextUrl.hash = "";
      if (nextUrl.protocol !== "https:" && nextUrl.protocol !== "http:") {
        return failed(
          source,
          url,
          new Error("Redirect Location is not an HTTP URL"),
          currentRobots,
          nextUrl.toString(),
        );
      }

      const sameHost = nextUrl.host === currentUrl.host;
      let nextRobots = currentRobots;
      if (!sameHost) {
        try {
          nextRobots = await robotsFor(nextUrl);
        } catch (error) {
          return failed(source, url, error, currentRobots, nextUrl.toString());
        }
      }
      if (!isPathAllowed(nextRobots, `${nextUrl.pathname}${nextUrl.search}`)) {
        return {
          source: source.slug,
          url,
          finalUrl: nextUrl.toString(),
          robots: {
            fetched: nextRobots.fetched,
            allowed: false,
            crawlDelayMs: nextRobots.crawlDelayMs,
            notes: sameHost
              ? nextRobots.notes
              : `redirected to ${nextUrl.host}: ${nextRobots.notes}`,
          },
          status: document.status,
          notModified: false,
          contentHash: null,
          etag: null,
          lastModified: null,
          fetchedAt: document.fetchedAt,
          body: null,
          error: sameHost
            ? "robots.txt disallows this path after redirect"
            : "robots.txt disallows this path on the final host",
        };
      }

      currentUrl = nextUrl;
      currentRobots = nextRobots;
      redirects += 1;
    }

    const finalUrl = currentUrl.toString();
    const finalTarget = currentUrl;
    const finalRobots = currentRobots;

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
      finalUrl,
      robots: {
        fetched: finalRobots.fetched,
        allowed: true,
        crawlDelayMs: Math.max(robots.crawlDelayMs ?? 0, finalRobots.crawlDelayMs ?? 0) || null,
        notes:
          finalTarget.host === target.host
            ? robots.notes
            : `redirected to ${finalTarget.host}: ${finalRobots.notes}`,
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
  finalUrl?: string,
): CrawlOutcome {
  return {
    source: source.slug,
    url,
    finalUrl: finalUrl ?? url,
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
  if (outcome.finalUrl !== outcome.url) lines.push(`Final:   ${outcome.finalUrl}`);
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
