/**
 * Scholarship extraction and seed contracts.
 *
 * `ScholarshipExtraction` is what a parser or extractor returns for one page.
 * `SeedScholarship` adds the stable slug used by the seed loader. Both share
 * the same evidence rule: a value without a snippet is not allowed to persist.
 */
import { z } from "./zod.js";

import { currencyCode, dateOnly, httpUrl, iso2Code, moneyAmount, slug } from "./common.js";
import { eligibilitySchema } from "./eligibility.js";
import { evidenceMapSchema } from "./evidence.js";
import {
  AWARD_TYPES,
  EFFORT_LEVELS,
  RECURRENCES,
  SCHOLARSHIP_STATUSES,
} from "./enums.js";

const shortLine = z.string().trim().min(1).max(300);
const valueText = shortLine;

const amountFields = {
  amount_min: moneyAmount.default(null),
  amount_max: moneyAmount.default(null),
  awards_count: z.number().int().min(0).max(1_000_000).nullable().default(null),
  currency: currencyCode.nullable().default(null),
};

function refineAmounts(
  value: {
    amount_min: number | null;
    amount_max: number | null;
    currency: string | null;
  },
  context: z.RefinementCtx,
): void {
  if (value.amount_min !== null && value.amount_max !== null && value.amount_min > value.amount_max) {
    context.addIssue({
      code: "custom",
      message: "amount_min must not exceed amount_max",
      path: ["amount_min"],
    });
  }

  const hasAmount = value.amount_min !== null || value.amount_max !== null;
  if (hasAmount && value.currency === null) {
    context.addIssue({
      code: "custom",
      message: "currency is required whenever an amount is stated",
      path: ["currency"],
    });
  }
}

const extractionShape = {
  title: shortLine,
  summary: z.string().trim().min(1).max(300),
  provider_name: shortLine,
  provider_country: iso2Code,
  provider_url: httpUrl,
  source_url: httpUrl,
  apply_url: httpUrl.nullable().default(null),
  award_type: z.enum(AWARD_TYPES),
  ...amountFields,
  /** A stated non-numeric value ("full tuition fees", "stipend"), verbatim and backed by evidence. */
  value_text: valueText.nullable().default(null),
  effort: z.enum(EFFORT_LEVELS).nullable().default(null),
  effort_hours_est: z.number().int().min(0).max(10_000).nullable().default(null),
  status: z.enum(SCHOLARSHIP_STATUSES),
  recurrence: z.enum(RECURRENCES).default("unknown"),
  next_deadline: dateOnly.nullable().default(null),
  eligibility: eligibilitySchema,
  evidence: evidenceMapSchema.default({}),
  confidence: z.number().min(0).max(1).default(0.5),
  last_verified_at: dateOnly.nullable().default(null),
} as const;

export const scholarshipExtractionSchema = z
  .strictObject(extractionShape)
  .superRefine(refineAmounts);

export type ScholarshipExtraction = z.infer<typeof scholarshipExtractionSchema>;

export const seedScholarshipSchema = z
  .strictObject({ slug, ...extractionShape })
  .superRefine(refineAmounts);

export type SeedScholarship = z.infer<typeof seedScholarshipSchema>;

export const seedDatasetSchema = z.array(seedScholarshipSchema);

/**
 * A record is only treated as verified when the page was fetched, a date is
 * recorded and the source did not explicitly mark it unverified.
 */
export function isVerified(scholarship: ScholarshipExtraction): boolean {
  return (
    scholarship.status !== "unverified" &&
    scholarship.last_verified_at !== null &&
    scholarship.confidence >= 0.5
  );
}
