/**
 * Polite HTTP fetching for the sourcing pipeline.
 *
 * Every request carries our user agent, waits for the host's rate limit (at
 * least one second) and sends the stored validators so an unchanged page comes
 * back as `304 Not Modified`. Bodies that are returned are hashed with SHA-256;
 * the hash is what tells the verifier whether a document really changed.
 */
import { createHash } from "node:crypto";

import type { RobotsRules } from "./robots.js";
import { EMPTY_ROBOTS, parseRobots } from "./robots.js";

export const DEFAULT_TIMEOUT_MS = 20_000;

/** Wait until `delayMs` has passed since the previous request to `host`. */
export type HostWait = (host: string, delayMs: number) => Promise<void>;

export interface RateLimiterOptions {
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

export function createHostRateLimiter(options: RateLimiterOptions = {}): HostWait {
  const { now = Date.now, sleep = defaultSleep } = options;
  const lastRequestAt = new Map<string, number>();

  return async (host, delayMs) => {
    const previous = lastRequestAt.get(host);
    if (previous !== undefined) {
      const wait = delayMs - (now() - previous);
      if (wait > 0) await sleep(wait);
    }
    lastRequestAt.set(host, now());
  };
}

export function hashBody(body: string): string {
  return createHash("sha256").update(body, "utf8").digest("hex");
}

export interface FetchedDocument {
  url: string;
  status: number;
  notModified: boolean;
  contentType: string | null;
  body: string | null;
  contentHash: string | null;
  etag: string | null;
  lastModified: string | null;
  location: string | null;
  fetchedAt: string;
}

export interface DocumentFetchOptions {
  userAgent: string;
  rateLimitMs: number;
  etag?: string | null;
  lastModified?: string | null;
  wait?: HostWait;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  now?: () => number;
  /** Set `manual` to inspect a redirect's Location and check robots before following. */
  redirect?: "follow" | "manual";
}

function isTextual(contentType: string | null): boolean {
  if (contentType === null) return false;
  return /^text\//i.test(contentType) || /(xml|json)/i.test(contentType);
}

/**
 * Fetch one document. HTTP error statuses are returned, not thrown: a 404 is a
 * fact the pipeline records. Network failures and timeouts reject.
 */
export async function fetchDocument(
  target: string,
  options: DocumentFetchOptions,
): Promise<FetchedDocument> {
  const {
    userAgent,
    rateLimitMs,
    etag = null,
    lastModified = null,
    wait,
    fetchImpl = fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    now = Date.now,
    redirect = "follow",
  } = options;

  const url = new URL(target);
  await wait?.(url.host, rateLimitMs);

  const headers: Record<string, string> = {
    "user-agent": userAgent,
    accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  };
  if (etag) headers["if-none-match"] = etag;
  if (lastModified) headers["if-modified-since"] = lastModified;

  const response = await fetchImpl(url, {
    redirect,
    signal: AbortSignal.timeout(timeoutMs),
    headers,
  });

  const fetchedAt = new Date(now()).toISOString();
  const contentType = response.headers.get("content-type");
  const location = response.headers.get("location");

  if (response.status === 304) {
    return {
      url: response.url || target,
      status: 304,
      notModified: true,
      contentType,
      body: null,
      contentHash: null,
      etag: response.headers.get("etag") ?? etag,
      lastModified: response.headers.get("last-modified") ?? lastModified,
      location,
      fetchedAt,
    };
  }

  const textual = response.ok && isTextual(contentType);
  const body = textual ? await response.text() : null;

  return {
    url: response.url || target,
    status: response.status,
    notModified: false,
    contentType,
    body,
    contentHash: body === null ? null : hashBody(body),
    etag: response.headers.get("etag"),
    lastModified: response.headers.get("last-modified"),
    location,
    fetchedAt,
  };
}

export interface RobotsFetchOptions {
  userAgent: string;
  wait?: HostWait;
  rateLimitMs?: number;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/** Fetch and parse `/robots.txt`. A missing or broken file allows crawling. */
export async function fetchRobots(
  baseUrl: string,
  options: RobotsFetchOptions,
): Promise<RobotsRules> {
  const {
    userAgent,
    wait,
    rateLimitMs = 1000,
    fetchImpl = fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options;
  const url = new URL("/robots.txt", baseUrl);
  await wait?.(url.host, rateLimitMs);

  try {
    const response = await fetchImpl(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "user-agent": userAgent },
    });

    if (!response.ok) {
      return { ...EMPTY_ROBOTS, notes: `robots.txt returned ${response.status}` };
    }

    return parseRobots(await response.text(), userAgent);
  } catch (error) {
    return {
      ...EMPTY_ROBOTS,
      notes: `robots.txt unreachable: ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
