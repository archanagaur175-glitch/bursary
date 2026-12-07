/**
 * Small XML helpers shared by the deterministic parsers.
 *
 * The pipeline has no DOM and no XML dependency: feeds and JSON-LD blocks are
 * scanned with anchored regular expressions, CDATA is unwrapped and the five
 * predefined entities plus numeric character references are decoded.
 */
const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "\u2013",
  mdash: "\u2014",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201c",
  rdquo: "\u201d",
  hellip: "\u2026",
};

export function decodeXmlEntities(text: string): string {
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

/** Unwrap CDATA, drop comments and tags, decode entities and collapse spaces. */
export function xmlToText(raw: string): string {
  const withoutCdata = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  const withoutComments = withoutCdata.replace(/<!--[\s\S]*?-->/g, " ");
  const withoutTags = withoutComments.replace(/<[^>]+>/g, " ");
  return decodeXmlEntities(withoutTags).replace(/\s+/g, " ").trim();
}

/** Read an attribute from a tag's attribute string, allowing either quote. */
export function attribute(attributes: string, name: string): string | null {
  const pattern = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i");
  const match = pattern.exec(attributes);
  if (!match) return null;
  const value = xmlToText(match[2] ?? match[3] ?? "");
  return value.length > 0 ? value : null;
}

/** Return the inner text of the first matching element, or null. */
export function firstElementText(block: string, names: readonly string[]): string | null {
  for (const name of names) {
    const pattern = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}>`, "i");
    const match = pattern.exec(block);
    if (match?.[1] !== undefined) {
      const text = xmlToText(match[1]);
      if (text.length > 0) return text;
    }
  }
  return null;
}
