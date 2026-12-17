/**
 * Reading a DAAD scholarship-database detail page.
 *
 * Detail pages carry one h2 with a `• DAAD` suffix, then h3 sections such as
 * Objective, Who can apply?, What can be funded?, Value and Application
 * documents. The entry/search page has an h2 without that suffix, so the title
 * marker is what separates a record from the database index or its JS bundle.
 * Entities stay literal in snippet bodies (the verifier reads the same
 * `htmlToText` output); a local decoder is used only for display fields.
 */
import { htmlToText } from "../../verify/page-text.js";
import { clip } from "../text.js";

const DAAD_TITLE_SUFFIX = /\s*(?:&bull;|•)\s*DAAD\s*$/i;
const HEADING = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;

export interface DaadSection {
  heading: string;
  body: string;
  rawHtml: string;
}

export interface DaadPage {
  url: string;
  /** Decoded title used for display and candidate identity. */
  title: string;
  /** `htmlToText` title; snippets cut from it stay verbatim. */
  titleRaw: string;
  /** Decoded Objective section, clipped to the 300-character contract. */
  summary: string;
  sections: DaadSection[];
  text: string;
}

const DAAD_ENTITIES: Record<string, string> = {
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
  bdquo: "\u201e",
  hellip: "\u2026",
  bull: "\u2022",
  euro: "\u20ac",
  pound: "\u00a3",
  yen: "\u00a5",
  cent: "\u00a2",
  acute: "\u00b4",
  not: "\u00ac",
  szlig: "\u00df",
  auml: "\u00e4",
  ouml: "\u00f6",
  uuml: "\u00fc",
  Auml: "\u00c4",
  Ouml: "\u00d6",
  Uuml: "\u00dc",
  aacute: "\u00e1",
  eacute: "\u00e9",
  iacute: "\u00ed",
  oacute: "\u00f3",
  uacute: "\u00fa",
  Aacute: "\u00c1",
  Eacute: "\u00c9",
  Iacute: "\u00cd",
  Oacute: "\u00d3",
  Uacute: "\u00da",
  agrave: "\u00e0",
  egrave: "\u00e8",
  igrave: "\u00ec",
  ograve: "\u00f2",
  ugrave: "\u00f9",
  Agrave: "\u00c0",
  Egrave: "\u00c8",
  Igrave: "\u00cc",
  Ograve: "\u00d2",
  Ugrave: "\u00d9",
  acirc: "\u00e2",
  ecirc: "\u00ea",
  icirc: "\u00ee",
  ocirc: "\u00f4",
  ucirc: "\u00fb",
  Acirc: "\u00c2",
  Ecirc: "\u00ca",
  Icirc: "\u00ce",
  Ocirc: "\u00d4",
  Ucirc: "\u00db",
  atilde: "\u00e3",
  ntilde: "\u00f1",
  otilde: "\u00f5",
  Atilde: "\u00c3",
  Ntilde: "\u00d1",
  Otilde: "\u00d5",
  ccedil: "\u00e7",
  Ccedil: "\u00c7",
  aring: "\u00e5",
  Aring: "\u00c5",
  aelig: "\u00e6",
  AElig: "\u00c6",
  oslash: "\u00f8",
  Oslash: "\u00d8",
  yacute: "\u00fd",
  yuml: "\u00ff",
};

/** Decode HTML entities for display text only, including Latin-1 names. */
export function decodeDaadEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]*);/g,
    (match, entity: string) => {
      if (entity.startsWith("#x") || entity.startsWith("#X")) {
        const code = Number.parseInt(entity.slice(2), 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      if (entity.startsWith("#")) {
        const code = Number.parseInt(entity.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      return DAAD_ENTITIES[entity] ?? match;
    },
  );
}

interface RawHeading {
  level: number;
  text: string;
  start: number;
  end: number;
}

function headingsOf(html: string): RawHeading[] {
  HEADING.lastIndex = 0;
  return [...html.matchAll(HEADING)].map((match) => ({
    level: Number(match[1] ?? 0),
    text: htmlToText(match[2] ?? "")
      .replace(/\s+/g, " ")
      .trim(),
    start: match.index ?? 0,
    end: (match.index ?? 0) + match[0].length,
  }));
}

export function readDaadPage(url: string, html: string): DaadPage | null {
  const headings = headingsOf(html);
  const titleHeading = headings.find((heading) => heading.level === 2);
  if (!titleHeading) return null;

  const suffix = DAAD_TITLE_SUFFIX.exec(titleHeading.text);
  if (!suffix) return null;
  const titleRaw = titleHeading.text.slice(0, suffix.index).replace(/\s+/g, " ").trim();
  if (titleRaw.length === 0) return null;
  const title = clip(decodeDaadEntities(titleRaw));
  if (title.length === 0) return null;

  const sections: DaadSection[] = [];
  for (const heading of headings.filter((entry) => entry.level === 3)) {
    const next = headings.find((entry) => entry.start > heading.start && entry.level <= 3);
    const rawHtml = html.slice(heading.end, next ? next.start : html.length);
    const body = htmlToText(rawHtml).replace(/\s+/g, " ").trim();
    if (body.length > 0) sections.push({ heading: heading.text, body, rawHtml });
  }

  const objective = sections.find((section) => /^Objective$/i.test(section.heading));
  if (!objective) return null;
  const summary = clip(decodeDaadEntities(objective.body));
  if (summary.length === 0) return null;

  return {
    url,
    title,
    titleRaw,
    summary,
    sections,
    text: htmlToText(html).replace(/\s+/g, " ").trim(),
  };
}
