/**
 * Evidence verifier.
 *
 * `verifyExtraction` takes a candidate and the visible text of the page it came
 * from, then removes every claim that the page does not prove. A missing,
 * non-verbatim, over-long or mismatched snippet nulls the field; it is never
 * repaired or estimated. Under CR-17 a candidate must still prove a stated
 * study level and at least one stated value — a numeric amount with its
 * currency or a non-numeric `value_text` — while a silent effort stays null
 * rather than rejecting the page (D064, D065).
 */
import {
  auditEvidence,
  normalizeWhitespace,
  requiredSeedEvidenceKeys,
  scholarshipExtractionSchema,
  type ScholarshipExtraction,
} from "@bursary/schema";

import { snippetStatesCurrency, snippetStatesNumber, snippetStatesText } from "./claims.js";

const AMOUNT_GROUP = ["amount_min", "amount_max", "currency"] as const;
const NUMERIC_FIELDS = ["amount_min", "amount_max", "awards_count"] as const;
const LEVEL_KEY = "eligibility.levels";

export interface VerificationResult {
  /** True when a sanitized, schema-valid record remains. */
  ok: boolean;
  value: ScholarshipExtraction | null;
  /** Fields that were nulled or emptied because their proof failed. */
  removed: string[];
  /** Why the whole candidate was rejected, when `ok` is false. */
  rejectedReason: string | null;
}

function reject(reason: string, removed: string[] = []): VerificationResult {
  return { ok: false, value: null, removed, rejectedReason: reason };
}

function dropField(record: Record<string, unknown>, key: string): void {
  if (key.startsWith("eligibility.")) {
    const eligibility = record["eligibility"] as Record<string, unknown>;
    const field = key.slice("eligibility.".length);
    eligibility[field] = Array.isArray(eligibility[field]) ? [] : null;
    return;
  }
  record[key] = null;
}

function isPopulated(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return false;
  return !Array.isArray(value) || value.length > 0;
}

export function verifyExtraction(input: unknown, pageText: string): VerificationResult {
  if (normalizeWhitespace(pageText).length === 0) {
    return reject("page text is empty; nothing can be verified");
  }

  const parsed = scholarshipExtractionSchema.safeParse(input);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const path = first?.path.join(".") || "(root)";
    return reject(
      `candidate failed the extraction schema at ${path}: ${first?.message ?? "invalid"}`,
    );
  }

  const record = parsed.data as unknown as Record<string, unknown>;
  const evidence = { ...parsed.data.evidence } as Record<string, string>;
  const keys = requiredSeedEvidenceKeys(record);
  const audit = auditEvidence(record, evidence, pageText, keys);

  const problems = new Set([...audit.missing, ...audit.unverified, ...audit.malformed]);

  if (problems.has(LEVEL_KEY)) {
    return reject("eligibility.levels has no verbatim evidence", [LEVEL_KEY]);
  }

  const numericMismatch = new Set(
    NUMERIC_FIELDS.filter((field) => {
      const stated = record[field];
      const snippet = evidence[field];
      return (
        typeof stated === "number" && snippet !== undefined && !snippetStatesNumber(snippet, stated)
      );
    }),
  );

  const currencyClaim = record["currency"];
  const currencySnippet = evidence["currency"];
  const currencyMismatch =
    typeof currencyClaim === "string" &&
    currencySnippet !== undefined &&
    !snippetStatesCurrency(currencySnippet, currencyClaim);

  const valueClaim = record["value_text"];
  const valueSnippet = evidence["value_text"];
  const valueMismatch =
    typeof valueClaim === "string" &&
    valueSnippet !== undefined &&
    !snippetStatesText(valueSnippet, valueClaim);

  const amountProblem =
    currencyMismatch ||
    numericMismatch.has("amount_min") ||
    numericMismatch.has("amount_max") ||
    AMOUNT_GROUP.some((field) => problems.has(field));

  const removed: string[] = [];
  const drop = (key: string): void => {
    const before = key.startsWith("eligibility.")
      ? (record["eligibility"] as Record<string, unknown>)[key.slice("eligibility.".length)]
      : record[key];
    dropField(record, key);
    delete evidence[key];
    if (isPopulated(before)) removed.push(key);
  };

  if (amountProblem) {
    for (const field of AMOUNT_GROUP) drop(field);
  }

  for (const key of problems) {
    if (key === LEVEL_KEY) continue;
    if (amountProblem && (AMOUNT_GROUP as readonly string[]).includes(key)) continue;
    drop(key);
  }

  if (numericMismatch.has("awards_count")) drop("awards_count");
  if (valueMismatch) drop("value_text");

  if (
    record["amount_min"] === null &&
    record["amount_max"] === null &&
    record["value_text"] === null
  ) {
    return reject("a stated value (numeric amount or value_text) is required", removed);
  }

  record["evidence"] = evidence;
  const sanitized = scholarshipExtractionSchema.safeParse(record);
  if (!sanitized.success) {
    const first = sanitized.error.issues[0];
    return reject(
      `sanitized candidate failed the extraction schema at ${first?.path.join(".") || "(root)"}: ${
        first?.message ?? "invalid"
      }`,
      removed,
    );
  }

  return { ok: true, value: sanitized.data, removed, rejectedReason: null };
}
