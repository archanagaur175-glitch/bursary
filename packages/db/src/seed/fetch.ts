/**
 * Politeness layer for one-off seed verification fetches.
 *
 * Every host is checked against its robots.txt before the first request and
 * requests to the same host are spaced by at least one second, or by the
 * Crawl-delay the site asks for when that is larger.
 */
export interface RobotsRules {
  /** `Disallow` paths that apply to us. */
  disallow: string[];
  /** `Allow` paths that override a broader disallow. */
  allow: string[];
  crawlDelayMs: number | null;
  fetched: boolean;
  notes: string;
}

export const BOT_USER_AGENT =
  "BursaryBot/0.1 (+https://github.com/archanagaur175-glitch/bursary; scholarship verification)";

const EMPTY_RULES: RobotsRules = {
  disallow: [],
  allow: [],
  crawlDelayMs: null,
  fetched: false,
  notes: "robots.txt not available",
};

function agentMatches(line: string): boolean {
  const agent = line.slice(line.indexOf(":") + 1).trim().toLowerCase();
  if (agent === "*") return true;
  return agent.length > 0 && BOT_USER_AGENT.toLowerCase().includes(agent);
}

/**
 * Parse the subset of robots.txt we act on: `User-agent`, `Disallow`, `Allow`
 * and `Crawl-delay`. Groups that do not match our agent are ignored, and an
 * empty `Disallow:` means "nothing is disallowed" for that group.
 */
export function parseRobots(text: string): RobotsRules {
  const lines = text.split(/\r?\n/);
  const rules: RobotsRules = { ...EMPTY_RULES, disallow: [], allow: [], fetched: true, notes: "" };

  let inGroup = false;
  let groupMatched = false;
  let sawDirective = false;

  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (line.length === 0) continue;

    const lower = line.toLowerCase();

    if (lower.startsWith("user-agent:")) {
      if (sawDirective) {
        groupMatched = false;
        sawDirective = false;
      }
      inGroup = true;
      groupMatched = groupMatched || agentMatches(line);
      continue;
    }

    if (!inGroup || !groupMatched) continue;

    if (lower.startsWith("disallow:")) {
      sawDirective = true;
      const path = line.slice(line.indexOf(":") + 1).trim();
      if (path.length > 0) rules.disallow.push(path);
      continue;
    }

    if (lower.startsWith("allow:")) {
      sawDirective = true;
      const path = line.slice(line.indexOf(":") + 1).trim();
      if (path.length > 0) rules.allow.push(path);
      continue;
    }

    if (lower.startsWith("crawl-delay:")) {
      sawDirective = true;
      const seconds = Number.parseFloat(line.slice(line.indexOf(":") + 1).trim());
      if (Number.isFinite(seconds) && seconds > 0) {
        rules.crawlDelayMs = Math.max(1000, Math.round(seconds * 1000));
      }
    }
  }

  return rules;
}

function matchesPrefix(path: string, rule: string): boolean {
  if (rule === "/") return true;
  return path === rule || path.startsWith(rule);
}

/** Longest matching rule wins, as the Robots Exclusion Protocol specifies. */
export function isPathAllowed(rules: RobotsRules, path: string): boolean {
  if (!rules.fetched) return true;

  let bestLength = -1;
  let allowed = true;

  for (const rule of rules.disallow) {
    if (matchesPrefix(path, rule) && rule.length > bestLength) {
      bestLength = rule.length;
      allowed = false;
    }
  }

  for (const rule of rules.allow) {
    if (matchesPrefix(path, rule) && rule.length >= bestLength) {
      bestLength = rule.length;
      allowed = true;
    }
  }

  return allowed;
}

export interface FetchedPage {
  url: string;
  status: number | null;
  contentType: string | null;
  body: string | null;
  error: string | null;
}

export interface FetchOptions {
  timeoutMs?: number;
  /** Injectable clock so the rate limiter can be tested. */
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

const lastRequestAt = new Map<string, number>();

export async function fetchPage(
  target: string,
  robots: RobotsRules,
  options: FetchOptions = {},
): Promise<FetchedPage> {
  const { timeoutMs = 20_000, now = Date.now, sleep = defaultSleep } = options;
  const url = new URL(target);
  const previous = lastRequestAt.get(url.host) ?? 0;
  const wait = Math.max(robots.crawlDelayMs ?? 1000, 1000) - (now() - previous);
  if (wait > 0) await sleep(wait);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    lastRequestAt.set(url.host, now());
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "user-agent": BOT_USER_AGENT,
        accept: "text/html,application/xhtml+xml",
      },
    });
    const contentType = response.headers.get("content-type");
    const body = contentType?.includes("html") ? await response.text() : null;
    return {
      url: response.url || target,
      status: response.status,
      contentType,
      body,
      error: null,
    };
  } catch (error) {
    return {
      url: target,
      status: null,
      contentType: null,
      body: null,
      error: error instanceof Error ? error.message : String(error),
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchRobots(
  baseUrl: string,
  options: FetchOptions = {},
): Promise<RobotsRules> {
  const { timeoutMs = 10_000 } = options;
  const url = new URL("/robots.txt", baseUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": BOT_USER_AGENT },
    });

    if (!response.ok) {
      return { ...EMPTY_RULES, notes: `robots.txt returned ${response.status}` };
    }

    return parseRobots(await response.text());
  } catch (error) {
    return {
      ...EMPTY_RULES,
      notes: `robots.txt unreachable: ${error instanceof Error ? error.message : String(error)}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
