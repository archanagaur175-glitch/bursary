/**
 * Per-host configuration for the generic evidence-backed HTML reader (CR-17).
 *
 * No host is enabled until the human has signed off its robots.txt and ToS
 * findings (step 7/8), so the registry starts empty. Every host config names
 * the selectors the reader trusts and the provider facts the candidate carries;
 * an alias may only redirect to a host listed in `hosts`.
 */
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
  /** Path prefix excluded from discovery and extraction. */
  excludePath?: string;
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
  providerName: string;
  providerCountry: string;
  providerUrl: string;
  studyCountryRules?: readonly StudyCountryRule[];
  /** Interpret ambiguous numeric dates as day/month/year. Default true. */
  dayFirst?: boolean;
}

/** Hosts enabled before sign-off. Deliberately empty (CR-17 steps 7/8). */
export const GENERIC_HOST_CONFIGS: readonly GenericHostConfig[] = [];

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
