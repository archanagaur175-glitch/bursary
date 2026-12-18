/**
 * Disciplines and institutions claimed by a DAAD detail page.
 *
 * Only explicit wording counts: a broad field enters `disciplines` when one of
 * its listed terms appears in the title or a description section, and a
 * universal phrase ("all academic disciplines", "any field of study") makes the
 * field unknown instead of universal. Institutions come from two explicit
 * selection constructions: a sentence naming the selected universities, or
 * `<strong>` blocks inside a sentence that introduces the selected host
 * institutions. Every claim keeps a verbatim snippet from the same section.
 */
import { htmlToText } from "../../verify/page-text.js";
import { snippetAt, splitSentences } from "../text.js";
import { decodeDaadEntities, type DaadPage, type DaadSection } from "./page.js";
import { DESCRIPTION_SECTION } from "./fields.js";

export const BROAD: Record<string, string> = {
  "00": "Generic programmes and qualifications",
  "01": "Education",
  "02": "Arts and humanities",
  "03": "Social sciences, journalism and information",
  "04": "Business, administration and law",
  "05": "Natural sciences, mathematics and statistics",
  "06": "Information and communication technologies",
  "07": "Engineering, manufacturing and construction",
  "08": "Agriculture, forestry, fisheries and veterinary",
  "09": "Health and welfare",
  "10": "Services",
};

const TERMS: ReadonlyArray<readonly [string, string]> = [
  ["performing arts", "02"],
  ["fine art", "02"],
  ["fine arts", "02"],
  ["visual communication", "02"],
  ["music", "02"],
  ["film", "02"],
  ["arts", "02"],
  ["art", "02"],
  ["humanities", "02"],
  ["musicology", "02"],
  ["social sciences", "03"],
  ["economics", "03"],
  ["psychology", "03"],
  ["journalism", "03"],
  ["political science", "03"],
  ["sociology", "03"],
  ["business administration", "04"],
  ["management", "04"],
  ["business", "04"],
  ["law", "04"],
  ["public policies", "04"],
  ["natural sciences", "05"],
  ["natural science", "05"],
  ["mathematics", "05"],
  ["physics", "05"],
  ["chemistry", "05"],
  ["biochemistry", "05"],
  ["molecular biology", "05"],
  ["biology", "05"],
  ["statistics", "05"],
  ["geology", "05"],
  ["astronomy", "05"],
  ["computer science", "06"],
  ["computer engineering", "06"],
  ["informatics", "06"],
  ["information technology", "06"],
  ["data science", "06"],
  ["intelligent systems", "06"],
  ["artificial intelligence", "06"],
  ["engineering sciences", "07"],
  ["engineering", "07"],
  ["architecture", "07"],
  ["urban design", "07"],
  ["urban development", "07"],
  ["urban planning", "07"],
  ["regional planning", "07"],
  ["landscape architecture", "07"],
  ["landscape planning", "07"],
  ["interior design", "07"],
  ["monument conservation", "07"],
  ["construction", "07"],
  ["manufacturing", "07"],
  ["agriculture", "08"],
  ["agricultural", "08"],
  ["forestry", "08"],
  ["fisheries", "08"],
  ["veterinary", "08"],
  ["nursing", "09"],
  ["medicine", "09"],
  ["medical laboratory", "09"],
  ["medical imaging", "09"],
  ["radiologic technology", "09"],
  ["physical therapy", "09"],
  ["pharmaceutical sciences", "09"],
  ["pharmacy", "09"],
  ["infectious diseases", "09"],
  ["intensive care", "09"],
  ["dentistry", "09"],
  ["public health", "09"],
  ["social work", "09"],
];

const TERMS_SORTED = [...TERMS].sort((a, b) => b[0].length - a[0].length);
const UNIVERSAL =
  /\b(?:all academic disciplines|all disciplines|almost all disciplines|any subject area|any field of study)\b/gi;
const FACULTY_OF =
  /\b(?:faculty|department|institute|school|centre|center|professorship|chair)\s+of\s*$/i;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Replace quoted spans with spaces so a quoted award name cannot trigger a guard. */
function stripQuoted(text: string): string {
  return text.replace(/[‘’'][^‘’']{1,90}[‘’']/g, (match) => " ".repeat(match.length));
}

interface Chunk {
  key: string;
  body: string;
}

interface FoundTerm {
  code: string;
  key: string;
  index: number;
  end: number;
}

export interface DisciplineClaim {
  codes: string[];
  names: string[];
  /** Names whose own terms appear in the chosen snippet. */
  statedNames: string[];
  snippet: string;
}

export function extractDisciplines(page: DaadPage): DisciplineClaim | null {
  const descriptions = page.sections.filter((section) => DESCRIPTION_SECTION.test(section.heading));
  const chunks: Chunk[] = [
    { key: "TITLE", body: page.titleRaw },
    ...descriptions.map((section, index) => ({ key: `section:${index}`, body: section.body })),
  ];

  for (const chunk of chunks) {
    UNIVERSAL.lastIndex = 0;
    if (UNIVERSAL.test(stripQuoted(chunk.body))) return null;
  }

  const consumed: Array<{ key: string; index: number; end: number }> = [];
  const found: FoundTerm[] = [];
  for (const [term, code] of TERMS_SORTED) {
    const pattern = new RegExp(`\\b${escapeRegExp(term)}\\b`, "gi");
    for (const chunk of chunks) {
      for (const match of chunk.body.matchAll(pattern)) {
        const index = match.index ?? 0;
        const end = index + match[0].length;
        if (
          consumed.some(
            (entry) => entry.key === chunk.key && index < entry.end && end > entry.index,
          )
        ) {
          continue;
        }
        const before = chunk.body.slice(Math.max(0, index - 60), index);
        if (FACULTY_OF.test(before)) continue;
        consumed.push({ key: chunk.key, index, end });
        found.push({ code, key: chunk.key, index, end });
      }
    }
  }

  const codes = [...new Set(found.map((entry) => entry.code))].sort();
  if (codes.length === 0) return null;

  let best: { size: number; snippet: string } | null = null;
  for (const chunk of chunks) {
    for (const sentence of splitSentences(chunk.body)) {
      const local = new Set<string>();
      for (const entry of found) {
        if (entry.key !== chunk.key) continue;
        if (entry.index >= sentence.start && entry.index < sentence.start + sentence.text.length) {
          local.add(entry.code);
        }
      }
      if (local.size === 0) continue;
      if (best === null || local.size > best.size) {
        const first = found
          .filter(
            (entry) =>
              entry.key === chunk.key &&
              entry.index >= sentence.start &&
              entry.index < sentence.start + sentence.text.length,
          )
          .sort((a, b) => a.index - b.index)[0];
        if (!first) continue;
        best = {
          size: local.size,
          snippet: snippetAt(chunk.body, first.index, first.end - first.index),
        };
      }
    }
  }

  const names = codes.map((code) => BROAD[code] ?? code);
  const statedNames = best
    ? names.filter((name) => {
        const code = Object.entries(BROAD).find(([, value]) => value === name)?.[0];
        if (!code) return false;
        return TERMS.some(
          ([term, termCode]) =>
            termCode === code && new RegExp(`\\b${escapeRegExp(term)}\\b`, "i").test(best.snippet),
        );
      })
    : [];

  return { codes, names, statedNames, snippet: best?.snippet ?? "" };
}

export interface InstitutionClaim {
  names: string[];
  snippet: string;
}

function cleanInstitution(raw: string): string {
  let decoded = decodeDaadEntities(raw.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  decoded = decoded.replace(/\s*\([^)]*\)\s*$/, "");
  const comma = decoded.indexOf(",");
  if (comma > 0) decoded = decoded.slice(0, comma);
  return decoded.trim();
}

function looksLikeInstitution(text: string): boolean {
  return /\b(?:Universit(?:y|ät|&auml;t|aet)|Hochschule|College|Institute|Academy|School)\b/i.test(
    text,
  );
}

function descriptionSections(page: DaadPage): DaadSection[] {
  return page.sections.filter((section) => DESCRIPTION_SECTION.test(section.heading));
}

export function extractInstitutions(page: DaadPage): InstitutionClaim | null {
  const sections = descriptionSections(page);

  for (const section of sections) {
    const match = /\bThe selected\b[^.]{0,120}?\bare\s+([^.]{3,240})\./i.exec(section.body);
    if (!match) continue;
    const rawNames = (match[1] ?? "")
      .split(/\s*,\s*|\s+and\s+/i)
      .map((part) => part.replace(/\s*\([^)]*\)\s*/g, " ").trim())
      .filter((part) => part.length > 0);
    const names = rawNames
      .map((part) => cleanInstitution(part))
      .filter((name) => name.length > 0 && name.length <= 160 && looksLikeInstitution(name));
    if (names.length >= 1 && names.length <= 4) {
      return { names: [...new Set(names)], snippet: match[0] };
    }
  }

  for (const section of sections) {
    if (!/\bselected\b[^.]{0,120}\buniversit/i.test(section.body)) continue;
    const strongs = [...section.rawHtml.matchAll(/<strong\b[^>]*>([\s\S]*?)<\/strong>/gi)]
      .map((match) =>
        htmlToText(match[1] ?? "")
          .replace(/\s+/g, " ")
          .trim(),
      )
      .filter((text) => text.length > 0 && looksLikeInstitution(text));
    const entries: Array<{ raw: string; name: string }> = [];
    for (const raw of strongs) {
      const name = cleanInstitution(raw);
      if (name.length > 0 && name.length <= 160) entries.push({ raw, name });
    }
    const names = [...new Set(entries.map((entry) => entry.name))];
    if (names.length < 1 || names.length > 4) continue;
    const first = entries[0];
    if (!first) continue;
    const index = section.body.indexOf(first.raw);
    if (index >= 0) {
      return {
        names,
        snippet: snippetAt(section.body, index, first.raw.length),
      };
    }
  }

  return null;
}
