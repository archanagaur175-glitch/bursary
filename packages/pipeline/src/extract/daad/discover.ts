/**
 * Same-host discovery for the DAAD scholarship database.
 *
 * The entry page loads the search corpus as `/bundles/daadstipendiendatenbanklsh/
 * data/a/js/scholarships.js`. That script declares `var scholarships = TAFFY([...])`
 * and every entry with `isDaad === 1` is a DAAD detail page keyed by its
 * `sapProgid`. Both hops stay on the approved `www2.daad.de` host; the detail
 * URL is the canonical query-string form the source registry points at.
 */
const APPROVED_HOST = "www2.daad.de";
const BUNDLE_PATH =
  /^\/bundles\/daadstipendiendatenbanklsh\/data\/[a-z0-9]+\/js\/scholarships\.js$/i;
const DETAIL_BASE =
  "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database";

function hrefOf(raw: string): string {
  return raw.trim().replace(/&amp;/gi, "&");
}

function scriptLinks(pageUrl: URL, html: string): string[] {
  const seen = new Set<string>();
  const links: string[] = [];
  for (const match of html.matchAll(/<script\b[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi)) {
    const raw = hrefOf(match[1] ?? match[2] ?? "");
    if (raw.length === 0) continue;
    let url: URL;
    try {
      url = new URL(raw, pageUrl);
    } catch {
      continue;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") continue;
    if (url.hostname.toLowerCase() !== APPROVED_HOST) continue;
    if (!BUNDLE_PATH.test(url.pathname)) continue;
    url.search = "";
    url.hash = "";
    const href = url.toString();
    if (seen.has(href)) continue;
    seen.add(href);
    links.push(href);
  }
  return links;
}

/** Read the JSON-like array inside `TAFFY([...])` without executing script. */
function parseScholarshipArray(js: string): unknown[] | null {
  const anchor = js.search(/var\s+scholarships\s*=\s*TAFFY\s*\(/);
  if (anchor < 0) return null;
  const start = js.indexOf("[", anchor);
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < js.length; index += 1) {
    const char = js[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "[") depth += 1;
    if (char === "]") {
      depth -= 1;
      if (depth === 0) {
        try {
          const parsed: unknown = JSON.parse(js.slice(start, index + 1));
          return Array.isArray(parsed) ? parsed : null;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function detailLinks(js: string): string[] {
  const entries = parseScholarshipArray(js);
  if (entries === null) return [];
  const seen = new Set<string>();
  const links: string[] = [];
  for (const entry of entries) {
    if (typeof entry !== "object" || entry === null) continue;
    const record = entry as Record<string, unknown>;
    if (String(record["isDaad"]) !== "1") continue;
    const id = String(record["sapProgid"] ?? "").trim();
    if (!/^\d+$/.test(id)) continue;
    const href = `${DETAIL_BASE}?detail=${id}`;
    if (seen.has(href)) continue;
    seen.add(href);
    links.push(href);
  }
  return links;
}

export function discoverDaadLinks(pageUrl: string, body: string): string[] {
  let base: URL;
  try {
    base = new URL(pageUrl);
  } catch {
    return [];
  }
  if (base.hostname.toLowerCase() !== APPROVED_HOST) return [];

  const scripts = scriptLinks(base, body);
  if (scripts.length > 0) return scripts;
  return detailLinks(body);
}
