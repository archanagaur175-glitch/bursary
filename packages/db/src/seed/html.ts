/**
 * Minimal HTML-to-text for evidence checking.
 *
 * The pipeline does not need a DOM: it needs the visible words of a page so a
 * snippet can be matched verbatim. Scripts, styles and comments are dropped,
 * block elements become spaces, and HTML entities are decoded.
 */
const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  hellip: "…",
  pound: "£",
  euro: "€",
  times: "×",
  middot: "·",
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (match, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    if (entity.startsWith("#")) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}

export function htmlToText(html: string): string {
  const withoutHead = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");

  const spaced = withoutHead
    .replace(/<\/?(p|div|section|article|header|footer|li|tr|td|th|h[1-6]|br|hr)\b[^>]*>/gi, " ")
    .replace(/<[^>]+>/g, " ");

  return decodeEntities(spaced).replace(/\s+/g, " ").trim();
}

/** Words that must appear for a page to be considered the same award page. */
export function textContainsAll(pageText: string, needles: readonly string[]): boolean {
  const haystack = pageText.toLowerCase();
  return needles.every((needle) => haystack.includes(needle.toLowerCase()));
}
