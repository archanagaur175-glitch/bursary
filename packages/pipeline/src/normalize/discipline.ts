/**
 * Discipline normaliser.
 *
 * Only the eleven ISCED-F 2013 broad fields are mapped, matching the taxonomy
 * seeds (D011). A broad field name or code matches directly; a short synonym
 * such as `engineering` or `nursing` resolves to its broad field. Anything else
 * stays unknown rather than being forced into a field.
 */
import { addUnique, matchKey, tokenKey } from "./key.js";

export interface DisciplineRecord {
  code: string;
  name: string;
  broad_code: string;
  broad_name: string;
}

export interface DisciplineIndex {
  lookup: Map<string, string | null>;
  known: Set<string>;
}

/** Common words that point at one broad field; longest phrase wins. */
const SYNONYMS: Record<string, string> = {
  "computer science": "06",
  "information technology": "06",
  "software engineering": "06",
  engineering: "07",
  architecture: "07",
  manufacturing: "07",
  construction: "07",
  medicine: "09",
  dentistry: "09",
  nursing: "09",
  pharmacy: "09",
  "public health": "09",
  "health sciences": "09",
  "social work": "09",
  business: "04",
  management: "04",
  accounting: "04",
  marketing: "04",
  commerce: "04",
  law: "04",
  economics: "03",
  "social sciences": "03",
  journalism: "03",
  psychology: "03",
  sociology: "03",
  politics: "03",
  "natural sciences": "05",
  "computer science and mathematics": "05",
  biology: "05",
  chemistry: "05",
  physics: "05",
  mathematics: "05",
  statistics: "05",
  "earth sciences": "05",
  education: "01",
  teaching: "01",
  agriculture: "08",
  forestry: "08",
  fisheries: "08",
  veterinary: "08",
  tourism: "10",
  hospitality: "10",
  "sport sciences": "10",
  arts: "02",
  humanities: "02",
  history: "02",
  languages: "02",
  philosophy: "02",
};

const SYNONYM_KEYS = Object.keys(SYNONYMS).sort((left, right) => right.length - left.length);

export function buildDisciplineIndex(records: readonly DisciplineRecord[]): DisciplineIndex {
  const lookup = new Map<string, string | null>();
  const known = new Set<string>();

  for (const record of records) {
    const broad = record.broad_code.trim();
    if (!/^[0-9]{2}$/.test(broad)) {
      throw new Error(`Discipline broad code must be two digits: ${record.broad_code}`);
    }
    known.add(broad);
    addUnique(lookup, broad, broad);
    addUnique(lookup, matchKey(record.broad_name), broad);
    addUnique(lookup, tokenKey(record.broad_name), broad);
  }

  return { lookup, known };
}

export function normalizeDiscipline(
  raw: string | null | undefined,
  index: DisciplineIndex,
): string | null {
  if (!raw) return null;
  const key = matchKey(raw);
  if (key.length === 0) return null;

  const direct = index.lookup.get(key) ?? index.lookup.get(tokenKey(raw));
  if (direct) return direct;

  for (const synonym of SYNONYM_KEYS) {
    if (!key.includes(synonym)) continue;
    const boundary = new RegExp(`(^| )${synonym.replace(/ /g, " ")}( |$)`).test(key);
    if (!boundary) continue;
    const code = SYNONYMS[synonym];
    if (code && index.known.has(code)) return code;
  }

  return null;
}

/** Every synonym target, exposed so a test can prove the table stays complete. */
export function synonymTargets(): string[] {
  return [...new Set(Object.values(SYNONYMS))].sort();
}
