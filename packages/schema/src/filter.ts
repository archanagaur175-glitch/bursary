/**
 * The user-facing filter contract.
 *
 * Unknown values are first-class: `includeUnknown` decides whether a record
 * with a null deadline or amount still matches a range filter. That keeps
 * "unknown" from silently behaving like "no".
 */
import { z } from "./zod.js";

import { currencyCode, dateOnly, iso2Code, moneyAmount } from "./common.js";
import {
  AWARD_TYPES,
  EFFORT_LEVELS,
  EDUCATION_LEVELS,
  FILTER_SORTS,
  RECURRENCES,
  SCHOLARSHIP_STATUSES,
} from "./enums.js";

const iso2List = z.array(iso2Code).max(250).default([]);
const enumList = <T extends readonly [string, ...string[]]>(values: T) =>
  z.array(z.enum(values)).default([]);

export const scholarshipFilterSchema = z
  .strictObject({
    q: z.string().trim().max(200).default(""),
    levels: enumList(EDUCATION_LEVELS),
    studyCountries: iso2List,
    citizenship: iso2Code.nullable().default(null),
    disciplines: z.array(z.string().trim().min(1).max(160)).max(50).default([]),
    institutions: z.array(z.string().trim().min(1).max(160)).max(50).default([]),
    awardTypes: enumList(AWARD_TYPES),
    effort: enumList(EFFORT_LEVELS),
    status: enumList(SCHOLARSHIP_STATUSES),
    recurrence: enumList(RECURRENCES),
    /** Amount filters only apply within one currency; no implicit FX conversion. */
    currency: currencyCode.nullable().default(null),
    amountMin: moneyAmount.default(null),
    amountMax: moneyAmount.default(null),
    deadlineBefore: dateOnly.nullable().default(null),
    includeUnknown: z.boolean().default(true),
    sort: z.enum(FILTER_SORTS).default("deadline"),
    page: z.number().int().min(1).max(1000).default(1),
    pageSize: z.number().int().min(1).max(100).default(24),
  })
  .refine(
    (value) =>
      value.amountMin === null || value.amountMax === null || value.amountMin <= value.amountMax,
    { message: "amountMin must not exceed amountMax", path: ["amountMin"] },
  );

export type ScholarshipFilter = z.infer<typeof scholarshipFilterSchema>;

export const DEFAULT_FILTER: ScholarshipFilter = scholarshipFilterSchema.parse({});

const facetBucket = z.record(z.string(), z.number().int().nonnegative());

export const facetCountsSchema = z.object({
  levels: facetBucket.default({}),
  studyCountries: facetBucket.default({}),
  disciplines: facetBucket.default({}),
  awardTypes: facetBucket.default({}),
  effort: facetBucket.default({}),
  status: facetBucket.default({}),
  total: z.number().int().nonnegative(),
});

export type FacetCounts = z.infer<typeof facetCountsSchema>;

export const scholarshipPageSchema = z.object({
  filter: scholarshipFilterSchema,
  facets: facetCountsSchema,
  total: z.number().int().nonnegative(),
  pageCount: z.number().int().nonnegative(),
});

export type ScholarshipPage = z.infer<typeof scholarshipPageSchema>;
