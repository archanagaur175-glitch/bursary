/**
 * Deterministic JSON-LD extraction.
 *
 * Scholarship catalogues increasingly publish `schema.org` data in
 * `<script type="application/ld+json">` blocks. Parsing those blocks gives the
 * extractor a stable, typed input instead of asking it to guess from prose.
 * A malformed block is reported, never thrown: one broken widget must not stop
 * a crawl.
 */
import { decodeXmlEntities } from "./xml.js";

export interface JsonLdBlock {
  /** Position of the block on the page, counted from zero. */
  index: number;
  /** Parsed JSON value, or null when the block is not valid JSON. */
  value: unknown;
  error: string | null;
}

const SCRIPT_PATTERN =
  /<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;

/** Return the raw text of every JSON-LD block, in page order. */
export function extractJsonLdScripts(html: string): string[] {
  const scripts: string[] = [];
  for (const match of html.matchAll(SCRIPT_PATTERN)) {
    const body = match[1];
    if (body !== undefined) scripts.push(body.trim());
  }
  return scripts;
}

function clean(raw: string): string {
  return raw
    .replace(/^<!--/, "")
    .replace(/-->$/, "")
    .replace(/^\/\*<!\[CDATA\[\*\//, "")
    .replace(/\/\*\]\]>\*\/$/, "")
    .trim();
}

function parseScript(raw: string): JsonLdBlock["value"] {
  const body = clean(raw);
  if (body.length === 0) throw new Error("empty JSON-LD block");
  return JSON.parse(body) as unknown;
}

/** Parse every JSON-LD block; invalid blocks carry their error and a null value. */
export function parseJsonLdBlocks(html: string): JsonLdBlock[] {
  return extractJsonLdScripts(html).map((raw, index) => {
    try {
      return { index, value: parseScript(raw), error: null };
    } catch (error) {
      // Some sites emit an HTML-escaped payload; a second pass is still exact.
      try {
        const decoded = decodeXmlEntities(clean(raw));
        return { index, value: JSON.parse(decoded) as unknown, error: null };
      } catch {
        return {
          index,
          value: null,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    }
  });
}

/** One `@type` value, normalised to the bare name (`https://schema.org/Scholarship` -> `Scholarship`). */
export function typeName(value: string): string {
  const trimmed = value.trim();
  const hash = trimmed.lastIndexOf("#");
  const slash = trimmed.lastIndexOf("/");
  return trimmed.slice(Math.max(hash, slash) + 1);
}

/** All `@type` names on a node, lower-cased for comparison. */
export function nodeTypes(node: unknown): string[] {
  if (node === null || typeof node !== "object" || Array.isArray(node)) return [];
  const type = (node as Record<string, unknown>)["@type"];
  if (typeof type === "string") return [typeName(type)];
  if (Array.isArray(type)) {
    return type.filter((entry): entry is string => typeof entry === "string").map(typeName);
  }
  return [];
}

export interface JsonLdNode {
  blockIndex: number;
  value: Record<string, unknown>;
}

/**
 * Flatten parsed blocks into the objects they describe. A top-level `@graph`
 * is expanded; every other object is returned as it appears, including nested
 * objects, so a caller can match on `@type` at any depth.
 */
export function jsonLdNodes(blocks: readonly JsonLdBlock[]): JsonLdNode[] {
  const nodes: JsonLdNode[] = [];
  const visit = (value: unknown, blockIndex: number, depth: number): void => {
    if (depth > 8) return;
    if (Array.isArray(value)) {
      for (const entry of value) visit(entry, blockIndex, depth + 1);
      return;
    }
    if (value === null || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    nodes.push({ blockIndex, value: record });
    for (const child of Object.values(record)) {
      if (child !== null && typeof child === "object") visit(child, blockIndex, depth + 1);
    }
  };

  for (const block of blocks) visit(block.value, block.index, 0);
  return nodes;
}

/** Nodes whose `@type` matches one of the requested names, case-insensitively. */
export function findNodesByType(
  blocks: readonly JsonLdBlock[],
  types: readonly string[],
): JsonLdNode[] {
  const wanted = new Set(types.map((type) => type.toLowerCase()));
  return jsonLdNodes(blocks).filter((node) =>
    nodeTypes(node.value).some((type) => wanted.has(type.toLowerCase())),
  );
}

/** Convenience: the distinct type names present on a page, sorted. */
export function jsonLdTypes(blocks: readonly JsonLdBlock[]): string[] {
  const seen = new Set<string>();
  for (const node of jsonLdNodes(blocks)) {
    for (const type of nodeTypes(node.value)) seen.add(type);
  }
  return [...seen].sort((left, right) => left.localeCompare(right));
}
