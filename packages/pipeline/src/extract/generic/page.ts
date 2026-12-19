/**
 * Reading one award page with a generic host config.
 *
 * A page is read only when its URL is on an accepted host (and under the
 * detail prefix when configured, outside the excluded prefix), every required
 * selector matches, and the title, summary and content selectors all resolve
 * to non-empty text. The content text is extracted from the original inner
 * HTML slice so evidence stays verbatim.
 */
import { htmlToText } from "../../verify/page-text.js";
import { clip } from "../text.js";
import { canonicalHostFor, pathMatchesPrefix, type GenericHostConfig } from "./config.js";
import { parseDocument, rawInnerHtml, type Document, type Element } from "./dom.js";
import { querySelector } from "./selector.js";

export interface GenericPage {
  url: string;
  title: string;
  summary: string;
  text: string;
  contentHtml: string;
}

function innerText(html: string, element: Element): string {
  return htmlToText(rawInnerHtml(html, element)).replace(/\s+/g, " ").trim();
}

export function readGenericPage(
  url: string,
  html: string,
  config: GenericHostConfig,
): GenericPage | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  if (canonicalHostFor(parsed.hostname, config) === null) return null;
  if (config.excludePath && pathMatchesPrefix(parsed.pathname, config.excludePath)) {
    return null;
  }
  if (config.detailPath && !pathMatchesPrefix(parsed.pathname, config.detailPath)) {
    return null;
  }

  let doc: Document;
  try {
    doc = parseDocument(html);
  } catch {
    return null;
  }

  for (const selector of config.requiredSelectors ?? []) {
    if (!querySelector(doc, selector)) return null;
  }

  const titleEl = querySelector(doc, config.titleSelector);
  const summaryEl = querySelector(doc, config.summarySelector);
  const contentEl = querySelector(doc, config.contentSelector);
  if (!titleEl || !summaryEl || !contentEl) return null;

  const title = innerText(html, titleEl);
  const summary = innerText(html, summaryEl);
  if (title.length === 0 || summary.length === 0) return null;

  const contentHtml = rawInnerHtml(html, contentEl);
  const text = htmlToText(contentHtml);
  if (text.trim().length === 0) return null;

  return {
    url: parsed.toString(),
    title: clip(title),
    summary: clip(summary),
    text,
    contentHtml,
  };
}
