/**
 * Deterministic RSS 2.0 and Atom parsing.
 *
 * Feeds are the cheapest way to notice a new scholarship page, so the parser
 * has to be stricter than a browser: it returns plain text, keeps the order of
 * items and never resolves a relative URL. Fields the feed does not provide
 * stay null; nothing is inferred.
 */
import { attribute, firstElementText, xmlToText } from "./xml.js";

export type FeedKind = "rss" | "atom" | "unknown";

export interface FeedItem {
  id: string | null;
  title: string;
  link: string | null;
  summary: string | null;
  published: string | null;
  categories: string[];
}

export interface ParsedFeed {
  kind: FeedKind;
  title: string | null;
  link: string | null;
  items: FeedItem[];
}

function feedKind(xml: string): FeedKind {
  if (/<rss\b/i.test(xml)) return "rss";
  if (/<feed\b/i.test(xml)) return "atom";
  return "unknown";
}

function itemBlocks(xml: string, tag: string): string[] {
  const pattern = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "gi");
  const blocks: string[] = [];
  for (const match of xml.matchAll(pattern)) {
    if (match[1] !== undefined) blocks.push(match[1]);
  }
  return blocks;
}

function categories(block: string): string[] {
  const found: string[] = [];
  const pattern = /<category\b([^>]*?)(?:\/>|>([\s\S]*?)<\/category>)/gi;
  for (const match of block.matchAll(pattern)) {
    const term = attribute(match[1] ?? "", "term");
    const text = term ?? (match[2] === undefined ? null : xmlToText(match[2]));
    if (text && !found.includes(text)) found.push(text);
  }
  return found;
}

function atomLink(block: string): string | null {
  let fallback: string | null = null;
  const pattern = /<link\b([^>]*?)\/?>/gi;
  for (const match of block.matchAll(pattern)) {
    const attributes = match[1] ?? "";
    const href = attribute(attributes, "href");
    if (!href) continue;
    const rel = attribute(attributes, "rel");
    if (rel === null || rel.toLowerCase() === "alternate") return href;
    fallback ??= href;
  }
  return fallback;
}

function rssItem(block: string): FeedItem {
  const title = firstElementText(block, ["title"]) ?? "";
  return {
    id: firstElementText(block, ["guid"]),
    title,
    link: firstElementText(block, ["link"]),
    summary: firstElementText(block, ["description", "content:encoded"]),
    published: firstElementText(block, ["pubDate", "dc:date"]),
    categories: categories(block),
  };
}

function atomItem(block: string): FeedItem {
  return {
    id: firstElementText(block, ["id"]),
    title: firstElementText(block, ["title"]) ?? "",
    link: atomLink(block),
    summary: firstElementText(block, ["summary", "content"]),
    published: firstElementText(block, ["published", "updated"]),
    categories: categories(block),
  };
}

function channelHeader(xml: string, tag: string): string {
  const pattern = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = pattern.exec(xml);
  return match?.[1] ?? "";
}

/** Parse an RSS or Atom document. Unknown input yields an empty `unknown` feed. */
export function parseFeed(xml: string): ParsedFeed {
  const kind = feedKind(xml);
  if (kind === "rss") {
    const channel = channelHeader(xml, "channel").replace(
      /<item\b[^>]*>[\s\S]*?<\/item>/gi,
      "",
    );
    return {
      kind,
      title: firstElementText(channel, ["title"]),
      link: firstElementText(channel, ["link"]),
      items: itemBlocks(xml, "item").map(rssItem),
    };
  }

  if (kind === "atom") {
    const header = channelHeader(xml, "feed").replace(
      /<entry\b[^>]*>[\s\S]*?<\/entry>/gi,
      "",
    );
    return {
      kind,
      title: firstElementText(header, ["title"]),
      link: atomLink(header),
      items: itemBlocks(xml, "entry").map(atomItem),
    };
  }

  return { kind, title: null, link: null, items: [] };
}
