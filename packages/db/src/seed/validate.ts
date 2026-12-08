/**
 * Seed-record validation: schema, then evidence, against the text of the page
 * that was fetched in this session.
 *
 * A record is only usable when it parses and every amount, deadline and
 * eligibility claim is backed by a verbatim snippet. Nothing is repaired by
 * guessing: an unusable record is reported and dropped.
 */
import {
  auditEvidence,
  requiredSeedEvidenceKeys,
  seedScholarshipSchema,
  type SeedScholarship,
} from "@bursary/schema";

export type EvidenceState = "ok" | "missing" | "unverified" | "malformed";

export interface FieldEvidence {
  field: string;
  state: EvidenceState;
}

export interface SeedRecordValidation {
  slug: string | null;
  schemaOk: boolean;
  schemaErrors: string[];
  evidence: FieldEvidence[];
  usable: boolean;
  /** The parsed record, present only when the schema accepted it. */
  record: SeedScholarship | null;
}

export interface SanitizedSeedRecord {
  slug: string | null;
  /** Fields nulled because their snippet was absent or not on the page. */
  nulled: string[];
  /** Reasons the record cannot be published at all. */
  blockers: string[];
  record: SeedScholarship | null;
}

const NULLABLE_TOP_LEVEL = new Set([
  "amount_min",
  "amount_max",
  "currency",
  "awards_count",
  "next_deadline",
]);

const ARRAY_ELIGIBILITY_FIELDS = new Set([
  "citizenship_in",
  "citizenship_not_in",
  "residency_in",
  "study_countries",
  "institutions",
  "disciplines",
  "tags_required",
  "tags_any",
  "language",
]);

/**
 * Tokens that unambiguously identify a currency inside a verbatim snippet.
 * Ambiguous symbols (`$`, `kr`, `R`) are deliberately absent: they must not
 * turn a guess into evidence.
 */
const CURRENCY_TOKENS: Record<string, readonly string[]> = {
  AUD: ["AUD", "A$"],
  BRL: ["BRL", "R$"],
  CAD: ["CAD", "C$", "CA$"],
  CHF: ["CHF"],
  CNY: ["CNY", "RMB"],
  CZK: ["CZK"],
  DKK: ["DKK"],
  EUR: ["EUR", "€", "euro", "euros"],
  GBP: ["GBP", "£"],
  HKD: ["HKD", "HK$"],
  HUF: ["HUF", "Ft"],
  INR: ["INR", "₹"],
  JPY: ["JPY", "¥"],
  KRW: ["KRW", "₩"],
  MXN: ["MXN"],
  NOK: ["NOK"],
  NZD: ["NZD", "NZ$"],
  PLN: ["PLN"],
  RUB: ["RUB", "₽"],
  SEK: ["SEK"],
  SGD: ["SGD", "S$"],
  TRY: ["TRY", "TL", "₺"],
  USD: ["USD", "US$"],
  ZAR: ["ZAR"],
};

export function snippetStatesCurrency(snippet: string, currency: string): boolean {
  const tokens = CURRENCY_TOKENS[currency.toUpperCase()];
  if (!tokens) return false;
  return tokens.some((token) => {
    if (/^[A-Za-z]+$/.test(token)) {
      return new RegExp(`\\b${token}\\b`, "i").test(snippet);
    }
    return snippet.includes(token);
  });
}

const NUMERIC_FIELDS = new Set(["amount_min", "amount_max", "awards_count"]);

/**
 * Check that a numeric claim is actually stated in its snippet, not merely that
 * the snippet exists. Thousands separators in every common style are accepted.
 */
export function snippetStatesNumber(snippet: string, value: number): boolean {
  const digits = String(Math.abs(value));
  const forms = new Set([
    digits,
    digits.replace(/\B(?=(\d{3})+(?!\d))/g, ","),
    digits.replace(/\B(?=(\d{3})+(?!\d))/g, ", "),
    digits.replace(/\B(?=(\d{3})+(?!\d))/g, "'"),
    digits.replace(/\B(?=(\d{3})+(?!\d))/g, "."),
    digits.replace(/\B(?=(\d{3})+(?!\d))/g, " "),
  ]);

  return [...forms].some((form) =>
    new RegExp(`(^|[^0-9])${form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^0-9]|$)`).test(snippet),
  );
}

interface SeedAuditResult {
  audit: ReturnType<typeof auditEvidence>;
  /** Numeric fields whose snippet exists but does not state the value. */
  mismatched: string[];
}

function auditSeedEvidence(
  record: SeedScholarship,
  evidence: Record<string, string>,
  pageText: string,
): SeedAuditResult {
  const value = record as unknown as Record<string, unknown>;
  const audit = auditEvidence(value, evidence, pageText, requiredSeedEvidenceKeys(value));

  const mismatched = [...NUMERIC_FIELDS].filter((field) => {
    const stated = value[field];
    const snippet = evidence[field];
    if (typeof stated !== "number" || !snippet) return false;
    return !snippetStatesNumber(snippet, stated);
  });

  return { audit, mismatched };
}

function formatIssues(issues: readonly { path: readonly PropertyKey[]; message: string }[]): string[] {
  return issues.map((issue) => {
    const path = issue.path.map((part) => String(part)).join(".");
    return `${path || "(root)"}: ${issue.message}`;
  });
}

export function validateSeedRecord(input: unknown, pageText: string): SeedRecordValidation {
  const slug =
    input && typeof input === "object" && "slug" in input && typeof input.slug === "string"
      ? input.slug
      : null;

  const parsed = seedScholarshipSchema.safeParse(input);

  if (!parsed.success) {
    return {
      slug,
      schemaOk: false,
      schemaErrors: formatIssues(parsed.error.issues),
      evidence: [],
      usable: false,
      record: null,
    };
  }

  const record = parsed.data;
  const { audit, mismatched } = auditSeedEvidence(record, record.evidence, pageText);

  const fields = new Set([
    ...requiredSeedEvidenceKeys(record as unknown as Record<string, unknown>),
    ...Object.keys(record.evidence),
  ]);

  const evidence: FieldEvidence[] = [...fields].sort().map((field) => {
    if (audit.malformed.includes(field)) return { field, state: "malformed" };
    if (audit.missing.includes(field)) return { field, state: "missing" };
    if (audit.unverified.includes(field) || mismatched.includes(field)) {
      return { field, state: "unverified" };
    }
    return { field, state: "ok" };
  });

  const usable =
    audit.missing.length === 0 &&
    audit.unverified.length === 0 &&
    audit.malformed.length === 0 &&
    mismatched.length === 0;

  return {
    slug,
    schemaOk: true,
    schemaErrors: [],
    evidence,
    usable,
    record: usable ? record : null,
  };
}

/**
 * Apply the evidence rule by nulling every unproven claim instead of keeping an
 * unbacked value. `eligibility.levels` cannot be nulled (the contract requires
 * one), so a record whose level is not on the page is blocked rather than
 * guessed.
 */
export function sanitizeSeedRecord(input: unknown, pageText: string): SanitizedSeedRecord {
  const slug =
    input && typeof input === "object" && "slug" in input && typeof input.slug === "string"
      ? input.slug
      : null;

  const parsed = seedScholarshipSchema.safeParse(input);
  if (!parsed.success) {
    return {
      slug,
      nulled: [],
      blockers: formatIssues(parsed.error.issues).map((issue) => `schema ${issue}`),
      record: null,
    };
  }

  const draft = structuredClone(parsed.data) as unknown as Record<string, unknown>;
  const eligibility = draft["eligibility"] as Record<string, unknown>;
  const evidence = { ...parsed.data.evidence } as Record<string, string>;
  const nulled: string[] = [];
  const blockers: string[] = [];

  // The amount snippet usually states the currency too ("£1,712 per month").
  // Reuse it only when the token is unambiguous for the declared currency.
  if (!evidence["currency"] && parsed.data.currency) {
    const amountSnippet = evidence["amount_max"] ?? evidence["amount_min"];
    if (amountSnippet && snippetStatesCurrency(amountSnippet, parsed.data.currency)) {
      evidence["currency"] = amountSnippet;
    }
  }

  const { audit, mismatched } = auditSeedEvidence(parsed.data, evidence, pageText);

  for (const key of [
    ...new Set([...audit.missing, ...audit.unverified, ...audit.malformed, ...mismatched]),
  ]) {
    delete evidence[key];

    if (key.startsWith("eligibility.")) {
      const field = key.slice("eligibility.".length);
      if (field === "levels") {
        blockers.push("eligibility.levels is not evidenced on the page");
        continue;
      }
      eligibility[field] = ARRAY_ELIGIBILITY_FIELDS.has(field) ? [] : null;
      nulled.push(key);
      continue;
    }

    if (NULLABLE_TOP_LEVEL.has(key)) {
      draft[key] = null;
      nulled.push(key);
    }
  }

  // A stated amount without a stated currency is not a usable claim.
  const hasAmount = draft["amount_min"] !== null || draft["amount_max"] !== null;
  if (hasAmount && draft["currency"] === null) {
    draft["amount_min"] = null;
    draft["amount_max"] = null;
    delete evidence["amount_min"];
    delete evidence["amount_max"];
    nulled.push("amount_min", "amount_max");
  }

  const hasCurrency = draft["currency"] !== null;
  if (!hasAmount && hasCurrency) {
    draft["currency"] = null;
    delete evidence["currency"];
    nulled.push("currency");
  }

  draft["evidence"] = evidence;

  const reparsed = seedScholarshipSchema.safeParse(draft);
  if (!reparsed.success) {
    return {
      slug,
      nulled: [...new Set(nulled)],
      blockers: [
        ...blockers,
        ...formatIssues(reparsed.error.issues).map((issue) => `schema ${issue}`),
      ],
      record: null,
    };
  }

  if (blockers.length > 0) {
    return { slug, nulled: [...new Set(nulled)], blockers, record: null };
  }

  return { slug, nulled: [...new Set(nulled)], blockers: [], record: reparsed.data };
}
