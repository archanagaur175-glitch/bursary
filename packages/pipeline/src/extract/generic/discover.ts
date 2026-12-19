/**
 * Same-host discovery for a configured generic host.
 *
 * Only links inside the configured discovery root are followed, only hosts the
 * config accepts (canonical or listed alias) survive, and only paths under the
 * configured detail prefix are kept. Documents, off-site links, fragments and
 * mail/script links are dropped before the job ever queues them.
 */
import { canonicalHostFor, pathMatchesPrefix, type GenericHostConfig } from "./config.js";
import { attrOf, parseDocument } from "./dom.js";
import { querySelector, querySelectorAll } from "./selector.js";

const FILE_EXTENSION = /\.(?:pdf|docx?|xlsx?|pptx?|zip|jpe?g|png|gif|webp|svg|csv|ics)$/i;

function baseHref(base: URL, stripQuery: boolean): string {
  const clone = new URL(base.href);
  clone.hash = "";
  if (stripQuery) clone.search = "";
  return clone.toString();
}

export function discoverGenericLinks(
  pageUrl: string,
  html: string,
  config: GenericHostConfig,
): string[] {
  let base: URL;
  try {
    base = new URL(pageUrl);
  } catch {
    return [];
  }
  if (base.protocol !== "https:" && base.protocol !== "http:") return [];
  if (canonicalHostFor(base.hostname, config) === null) return [];

  let doc;
  try {
    doc = parseDocument(html);
  } catch {
    return [];
  }

  const root = querySelector(doc, config.discoverSelector ?? "body");
  if (!root) return [];

  const stripQuery = config.stripQuery !== false;
  const self = baseHref(base, stripQuery);
  const seen = new Set<string>();
  const links: string[] = [];

  for (const anchor of querySelectorAll(root, "a[href]")) {
    const raw = (attrOf(anchor, "href") ?? "").trim();
    if (raw.length === 0 || raw.startsWith("#") || /^(?:mailto|tel|javascript|data):/i.test(raw)) {
      continue;
    }

    let url: URL;
    try {
      url = new URL(raw, base);
    } catch {
      continue;
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") continue;
    if (url.port !== "") continue;

    const canonical = canonicalHostFor(url.hostname, config);
    if (canonical === null) continue;
    url.hostname = canonical;

    if (config.excludePath && pathMatchesPrefix(url.pathname, config.excludePath)) {
      continue;
    }
    if (config.detailPath && !pathMatchesPrefix(url.pathname, config.detailPath)) {
      continue;
    }
    if (FILE_EXTENSION.test(url.pathname)) continue;

    url.hash = "";
    if (stripQuery) url.search = "";
    const href = url.toString();
    if (href === self || seen.has(href)) continue;
    seen.add(href);
    links.push(href);
  }

  return links;
}
