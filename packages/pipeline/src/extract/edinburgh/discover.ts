/**
 * Same-host link discovery for the University of Edinburgh funding subsite.
 *
 * Only links inside `<main>` are considered, only the approved final host is
 * accepted (`www.ed.ac.uk` redirects there path-for-path and is normalised), and
 * only the two funding path prefixes are followed. Documents and off-site
 * links are dropped before the job ever queues them.
 */
const APPROVED_HOST = "registryservices.ed.ac.uk";
const REDIRECT_HOST = "www.ed.ac.uk";
const PATH_PREFIXES = ["/student-funding/", "/scholarships-and-student-funding/"];
const FILE_EXTENSION = /\.(?:pdf|docx?|xlsx?|pptx?|zip|jpe?g|png|gif|webp|svg|csv)$/i;

function hrefOf(raw: string): string {
  return raw.trim().replace(/&amp;/gi, "&");
}

export function discoverFundingLinks(pageUrl: string, html: string): string[] {
  const main = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1];
  if (!main) return [];

  let base: URL;
  try {
    base = new URL(pageUrl);
  } catch {
    return [];
  }

  const seen = new Set<string>();
  const links: string[] = [];

  for (const match of main.matchAll(/<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    const raw = hrefOf(match[1] ?? match[2] ?? "");
    if (raw.length === 0 || raw.startsWith("#") || /^(?:mailto|tel|javascript):/i.test(raw)) {
      continue;
    }

    let url: URL;
    try {
      url = new URL(raw, base);
    } catch {
      continue;
    }

    if (url.protocol !== "https:" && url.protocol !== "http:") continue;
    const host = url.hostname.toLowerCase();
    if (host === REDIRECT_HOST) url.hostname = APPROVED_HOST;
    if (url.hostname.toLowerCase() !== APPROVED_HOST) continue;
    if (!PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) continue;
    if (FILE_EXTENSION.test(url.pathname)) continue;

    url.search = "";
    url.hash = "";
    const href = url.toString();
    if (href === base.toString() || seen.has(href)) continue;
    seen.add(href);
    links.push(href);
  }

  return links;
}
