/**
 * robots.txt handling for the sourcing pipeline.
 *
 * The parser follows the subset of RFC 9309 the fetcher needs: `User-agent`
 * groups, `Allow`, `Disallow` and `Crawl-delay`. Wildcards (`*`) and the
 * end-anchor (`$`) are supported, and the longest matching rule wins.
 */
export interface RobotsRules {
  disallow: string[];
  allow: string[];
  crawlDelayMs: number | null;
  fetched: boolean;
  notes: string;
}

export const EMPTY_ROBOTS: RobotsRules = {
  disallow: [],
  allow: [],
  crawlDelayMs: null,
  fetched: false,
  notes: "robots.txt not available",
};

interface Group {
  agents: string[];
  allow: string[];
  disallow: string[];
  crawlDelayMs: number | null;
}

function productToken(userAgent: string): string {
  return (userAgent.split(/[/\s]/, 1)[0] ?? "").toLowerCase();
}

function parseGroups(text: string): Group[] {
  const groups: Group[] = [];
  let group: Group | null = null;
  let lastWasAgent = false;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (line.length === 0) continue;

    const separator = line.indexOf(":");
    if (separator < 0) continue;
    const key = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();

    if (key === "user-agent") {
      if (!lastWasAgent || group === null) {
        group = { agents: [], allow: [], disallow: [], crawlDelayMs: null };
        groups.push(group);
      }
      group.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }

    lastWasAgent = false;
    if (group === null) continue;

    if (key === "allow" && value.length > 0) group.allow.push(value);
    if (key === "disallow" && value.length > 0) group.disallow.push(value);
    if (key === "crawl-delay") {
      const seconds = Number.parseFloat(value);
      if (Number.isFinite(seconds) && seconds > 0) {
        group.crawlDelayMs = Math.max(1000, Math.round(seconds * 1000));
      }
    }
  }

  return groups;
}

/**
 * Parse robots.txt for our bot. When both a named group and `*` match, the
 * named group wins; when several named groups match, their rules are merged.
 */
export function parseRobots(text: string, userAgent: string): RobotsRules {
  const product = productToken(userAgent);
  const groups = parseGroups(text);
  const named = groups.filter((group) => group.agents.includes(product));
  const wildcard = groups.filter((group) => group.agents.includes("*"));
  const matching = named.length > 0 ? named : wildcard;

  if (matching.length === 0) {
    return { ...EMPTY_ROBOTS, fetched: true, notes: "no matching user-agent group" };
  }

  const disallow = matching.flatMap((group) => group.disallow);
  const allow = matching.flatMap((group) => group.allow);
  const delays = matching
    .map((group) => group.crawlDelayMs)
    .filter((delay): delay is number => delay !== null);

  return {
    disallow,
    allow,
    crawlDelayMs: delays.length > 0 ? Math.max(...delays) : null,
    fetched: true,
    notes: named.length > 0 ? "matched our user-agent group" : "matched the * group",
  };
}

function ruleToRegExp(rule: string): RegExp {
  const anchored = rule.endsWith("$");
  const body = anchored ? rule.slice(0, -1) : rule;
  const escaped = body.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp(`^${escaped}${anchored ? "$" : ".*"}`);
}

function matches(path: string, rules: readonly string[]): string | null {
  let best: string | null = null;
  for (const rule of rules) {
    if (ruleToRegExp(rule).test(path) && (best === null || rule.length > best.length)) {
      best = rule;
    }
  }
  return best;
}

/** An unavailable robots.txt means "no restrictions", not "blocked". */
export function isPathAllowed(rules: RobotsRules, path: string): boolean {
  if (!rules.fetched) return true;

  const disallowed = matches(path, rules.disallow);
  const allowed = matches(path, rules.allow);
  if (disallowed === null) return true;
  if (allowed === null) return false;
  return allowed.length >= disallowed.length;
}
