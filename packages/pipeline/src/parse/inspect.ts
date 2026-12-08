/**
 * Read-only inspection of one fetched document.
 *
 * `pipeline parse` uses this to show what a cached page offers before the
 * extractor is written: JSON-LD types and scholarship nodes, or feed items.
 * It never fetches anything and never guesses a missing field.
 */
import { findNodesByType, jsonLdTypes, parseJsonLdBlocks } from "./jsonld.js";
import { parseFeed, type FeedKind } from "./rss.js";

export interface DocumentParseReport {
  jsonLd: {
    blocks: number;
    errors: number;
    types: string[];
    scholarships: number;
  };
  feed: {
    kind: FeedKind;
    title: string | null;
    items: number;
  };
}

/** True when the text looks like an RSS or Atom document rather than HTML. */
export function isFeedDocument(text: string): boolean {
  return /<rss\b|<feed\b/i.test(text);
}

export function inspectDocument(text: string): DocumentParseReport {
  const blocks = parseJsonLdBlocks(text);
  const feed = isFeedDocument(text) ? parseFeed(text) : null;

  return {
    jsonLd: {
      blocks: blocks.length,
      errors: blocks.filter((block) => block.error !== null).length,
      types: jsonLdTypes(blocks),
      scholarships: findNodesByType(blocks, [
        "Scholarship",
        "EducationalOccupationalProgram",
      ]).length,
    },
    feed: feed
      ? { kind: feed.kind, title: feed.title, items: feed.items.length }
      : { kind: "unknown", title: null, items: 0 },
  };
}

export function formatParseReport(path: string, report: DocumentParseReport): string {
  const lines: string[] = [`File:    ${path}`];
  const { jsonLd, feed } = report;

  if (jsonLd.blocks > 0) {
    lines.push(
      `JSON-LD: ${jsonLd.blocks} block(s), ${jsonLd.errors} invalid, ` +
        `${jsonLd.scholarships} scholarship node(s)`,
    );
    lines.push(`types:   ${jsonLd.types.length > 0 ? jsonLd.types.join(", ") : "(none)"}`);
  } else {
    lines.push("JSON-LD: no blocks found");
  }

  if (feed.kind !== "unknown") {
    lines.push(`Feed:    ${feed.kind} — ${feed.items} item(s)`);
    if (feed.title) lines.push(`title:   ${feed.title}`);
  } else {
    lines.push("Feed:    not an RSS or Atom document");
  }

  return lines.join("\n");
}
