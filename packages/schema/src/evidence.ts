/**
 * Evidence contracts and the pure helpers behind the data-honesty rule:
 * every non-null claim on a scholarship must be backed by a verbatim snippet
 * from the page that was fetched.
 */
import { z } from "./zod.js";

export const EVIDENCE_MAX_WORDS = 30;
export const EVIDENCE_MAX_CHARS = 400;

/** Every field that may carry evidence. Keys mirror the database paths. */
export const EVIDENCE_FIELDS = [
  "title",
  "summary",
  "provider_name",
  "provider_url",
  "source_url",
  "apply_url",
  "award_type",
  "amount_min",
  "amount_max",
  "currency",
  "value_text",
  "awards_count",
  "effort",
  "effort_hours_est",
  "status",
  "recurrence",
  "next_deadline",
  "eligibility.levels",
  "eligibility.citizenship_in",
  "eligibility.citizenship_not_in",
  "eligibility.residency_in",
  "eligibility.study_countries",
  "eligibility.institutions",
  "eligibility.disciplines",
  "eligibility.min_gpa",
  "eligibility.gpa_scale",
  "eligibility.age_min",
  "eligibility.age_max",
  "eligibility.need_based",
  "eligibility.merit_based",
  "eligibility.tags_required",
  "eligibility.tags_any",
  "eligibility.language",
  "eligibility.notes",
] as const;

export type EvidenceField = (typeof EVIDENCE_FIELDS)[number];

/** Collapse runs of whitespace so snippets survive HTML line wrapping. */
export function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function countWords(text: string): number {
  const normalized = normalizeWhitespace(text);
  return normalized.length === 0 ? 0 : normalized.split(" ").length;
}

export function isVerbatim(snippet: string, pageText: string): boolean {
  const needle = normalizeWhitespace(snippet);
  if (needle.length === 0) return false;
  return normalizeWhitespace(pageText).includes(needle);
}

export const evidenceSnippet = z
  .string()
  .trim()
  .min(1)
  .max(EVIDENCE_MAX_CHARS)
  .refine((value) => countWords(value) <= EVIDENCE_MAX_WORDS, {
    message: `Evidence snippets must be ${EVIDENCE_MAX_WORDS} words or fewer`,
  });

export const evidenceMapSchema = z.partialRecord(z.enum(EVIDENCE_FIELDS), evidenceSnippet);

export type EvidenceMap = z.infer<typeof evidenceMapSchema>;

/**
 * Return the evidence keys that are required by the values present in a record.
 * Null, empty arrays and empty strings are unknown, so they never require proof.
 */
export function requiredEvidenceKeys(value: Record<string, unknown>): string[] {
  const keys: string[] = [];

  for (const [key, entry] of Object.entries(value)) {
    if (key === "evidence" || key === "eligibility" || key === "slug") continue;
    if (entry === null || entry === undefined || entry === "") continue;
    keys.push(key);
  }

  const eligibility = value["eligibility"];
  if (eligibility && typeof eligibility === "object") {
    for (const [key, entry] of Object.entries(eligibility as Record<string, unknown>)) {
      if (entry === null || entry === undefined || entry === "") continue;
      if (Array.isArray(entry) && entry.length === 0) continue;
      keys.push(`eligibility.${key}`);
    }
  }

  return keys;
}

export interface EvidenceAudit {
  /** Keys that carry a value but have no snippet. */
  missing: string[];
  /** Keys whose snippet is not found in the supplied page text. */
  unverified: string[];
  /** Snippets that are not valid under the 30-word rule. */
  malformed: string[];
}

/**
 * Fields that must carry evidence in the seed dataset.
 *
 * The constitution requires proof for eligibility, amount and deadline claims.
 * Titles, summaries and provider URLs are not claims about the award's terms,
 * so a seed record may omit them; extraction records may still provide them.
 */
export const SEED_EVIDENCE_FIELDS = [
  "amount_min",
  "amount_max",
  "currency",
  "value_text",
  "awards_count",
  "next_deadline",
] as const;

export function requiredSeedEvidenceKeys(value: Record<string, unknown>): string[] {
  return requiredEvidenceKeys(value).filter(
    (key) =>
      key.startsWith("eligibility.") ||
      (SEED_EVIDENCE_FIELDS as readonly string[]).includes(key),
  );
}

export function auditEvidence(
  value: Record<string, unknown>,
  evidence: Record<string, string>,
  pageText: string,
  keys: readonly string[] = requiredEvidenceKeys(value),
): EvidenceAudit {
  const missing: string[] = [];
  const unverified: string[] = [];
  const malformed: string[] = [];

  for (const key of keys) {
    const snippet = evidence[key];
    if (!snippet) {
      missing.push(key);
      continue;
    }
    if (countWords(snippet) > EVIDENCE_MAX_WORDS) {
      malformed.push(key);
    }
    if (pageText.length > 0 && !isVerbatim(snippet, pageText)) {
      unverified.push(key);
    }
  }

  return { missing, unverified, malformed };
}
