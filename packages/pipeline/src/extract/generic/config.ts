/**
 * Per-host configuration for the generic evidence-backed HTML reader (CR-17).
 *
 * Each host config is enabled only after the human has signed off its
 * robots.txt and ToS findings (`docs/cr-17-us-sources.md`). Every config names
 * the selectors the reader trusts and the provider facts the candidate carries;
 * an alias may only redirect to a host listed in `hosts`. Path rules bound what
 * is crawled and extracted: prefixes match on segment boundaries and patterns
 * match the full pathname.
 */
import { US_HOST_CONFIGS } from "./hosts/index.js";

export interface StudyCountryRule {
  /** ISO alpha-2 code asserted when the pattern matches the page text. */
  code: string;
  /** Pattern naming where the award is studied. */
  pattern: RegExp;
}

export interface GenericHostConfig {
  /** Stable identifier used in the extractor name (`generic:<id>`). */
  id: string;
  /** Accepted hosts; the first entry is canonical. */
  hosts: readonly string[];
  /** Alternate host spellings mapped to a canonical host in `hosts`. */
  aliases?: Readonly<Record<string, string>>;
  /** Selector whose links feed discovery. Default `body`. */
  discoverSelector?: string;
  /** Path prefix that marks an award detail page. */
  detailPath?: string;
  /** Additional path prefixes that mark award detail pages. */
  detailPaths?: readonly string[];
  /** Full-pathname patterns that mark award detail pages. */
  detailPatterns?: readonly RegExp[];
  /** Path prefix excluded from discovery and extraction. */
  excludePath?: string;
  /** Additional path prefixes excluded from discovery and extraction. */
  excludePaths?: readonly string[];
  /** Full-pathname patterns excluded from discovery and extraction. */
  excludePatterns?: readonly RegExp[];
  /** Path prefixes for index/listing pages followed for discovery but never extracted. */
  indexPath?: string;
  /** Additional index/listing path prefixes (discovery only, never extracted). */
  indexPaths?: readonly string[];
  /** Full-pathname patterns for index/listing pages (discovery only, never extracted). */
  indexPatterns?: readonly RegExp[];
  /** Title patterns that mark a news or announcement page rather than an award. */
  titleExcludePatterns?: readonly RegExp[];
  /** Selector for the award content the reader treats as page text. */
  contentSelector: string;
  /** Selector for the award title (required). */
  titleSelector: string;
  /** Selector for the award summary (required). */
  summarySelector: string;
  /** Selectors that must all match for the page to be read as an award. */
  requiredSelectors?: readonly string[];
  /** Drop query strings during discovery. Default true. */
  stripQuery?: boolean;
  /** Patterns whose matching sentences are masked before any analysis. */
  sentenceExcludePatterns?: readonly RegExp[];
  providerName: string;
  providerCountry: string;
  providerUrl: string;
  studyCountryRules?: readonly StudyCountryRule[];
  /** Interpret ambiguous numeric dates as day/month/year. Default true. */
  dayFirst?: boolean;
}

/** Hosts enabled after human sign-off (CR-17 step 8; `docs/cr-17-us-sources.md`). */
export const GENERIC_HOST_CONFIGS: readonly GenericHostConfig[] = US_HOST_CONFIGS;

export function normalizeHost(hostname: string): string {
  return hostname.trim().toLowerCase().replace(/\.$/, "");
}

function normalizedHosts(config: GenericHostConfig): string[] {
  return config.hosts.map(normalizeHost).filter((host) => host.length > 0);
}

/**
 * Resolve a hostname to a canonical host listed in the config, or null.
 * An alias whose target is not configured is refused rather than followed.
 */
export function canonicalHostFor(hostname: string, config: GenericHostConfig): string | null {
  const host = normalizeHost(hostname);
  if (host.length === 0) return null;
  const hosts = normalizedHosts(config);

  for (const candidate of hosts) {
    if (candidate === host) return candidate;
  }

  for (const [alias, target] of Object.entries(config.aliases ?? {})) {
    if (normalizeHost(alias) !== host) continue;
    const canonical = normalizeHost(target);
    return hosts.includes(canonical) ? canonical : null;
  }

  return null;
}

/** Find the first configured host that accepts this URL's hostname. */
export function configForUrl(
  url: string,
  configs: readonly GenericHostConfig[] = GENERIC_HOST_CONFIGS,
): GenericHostConfig | null {
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return null;
  }
  for (const config of configs) {
    if (canonicalHostFor(hostname, config) !== null) return config;
  }
  return null;
}

/** Path-prefix match on a segment boundary (`/awards` matches `/awards/x`). */
export function pathMatchesPrefix(pathname: string, prefix: string): boolean {
  const base = prefix.trim();
  if (base.length === 0) return false;
  const normalized = base.startsWith("/") ? base : `/${base}`;
  if (normalized === "/") return true;
  const trimmed = normalized.replace(/\/+$/, "");
  return pathname === trimmed || pathname.startsWith(`${trimmed}/`);
}

function pathMatchesAnyPrefix(
  pathname: string,
  prefixes: readonly (string | undefined)[],
): boolean {
  return prefixes.some(
    (prefix): prefix is string => typeof prefix === "string" && pathMatchesPrefix(pathname, prefix),
  );
}

function pathMatchesAnyPattern(
  pathname: string,
  patterns: readonly (RegExp | undefined)[],
): boolean {
  return patterns.some((pattern) => {
    if (!(pattern instanceof RegExp)) return false;
    const safe = new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, ""));
    return safe.test(pathname);
  });
}

/** True when a pathname is excluded from both discovery and extraction. */
export function isExcludedPath(pathname: string, config: GenericHostConfig): boolean {
  return (
    pathMatchesAnyPrefix(pathname, [config.excludePath, ...(config.excludePaths ?? [])]) ||
    pathMatchesAnyPattern(pathname, config.excludePatterns ?? [])
  );
}

function matchesDetailRules(pathname: string, config: GenericHostConfig): boolean {
  const prefixes = [config.detailPath, ...(config.detailPaths ?? [])].filter(
    (value): value is string => typeof value === "string",
  );
  const patterns = config.detailPatterns ?? [];
  if (prefixes.length === 0 && patterns.length === 0) return true;
  return pathMatchesAnyPrefix(pathname, prefixes) || pathMatchesAnyPattern(pathname, patterns);
}

/** True when a pathname names an index/listing page followed for discovery only. */
export function isIndexPath(pathname: string, config: GenericHostConfig): boolean {
  return (
    pathMatchesAnyPrefix(pathname, [config.indexPath, ...(config.indexPaths ?? [])]) ||
    pathMatchesAnyPattern(pathname, config.indexPatterns ?? [])
  );
}

/** True when a pathname may be queued by discovery (detail or index pages). */
export function isDiscoverablePath(pathname: string, config: GenericHostConfig): boolean {
  if (isExcludedPath(pathname, config)) return false;
  return isIndexPath(pathname, config) || matchesDetailRules(pathname, config);
}

/** True when a pathname may be read as an award detail page (never an index page). */
export function isDetailPath(pathname: string, config: GenericHostConfig): boolean {
  if (isExcludedPath(pathname, config)) return false;
  if (isIndexPath(pathname, config)) return false;
  return matchesDetailRules(pathname, config);
}

/** True when a page title matches any configured exclusion (news/announcement pages). */
export function titleMatchesPatterns(title: string, config: GenericHostConfig): boolean {
  const patterns = config.titleExcludePatterns ?? [];
  return patterns.some((pattern) => {
    if (!(pattern instanceof RegExp)) return false;
    const safe = new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, ""));
    return safe.test(title);
  });
}
