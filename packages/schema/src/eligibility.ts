/**
 * Eligibility contract for a scholarship.
 *
 * Field names are snake_case on purpose: they match the database columns and
 * the evidence keys, so a claim and its proof always share one path.
 */
import { z } from "./zod.js";

import { iso2Code, gpaValue } from "./common.js";
import { EDUCATION_LEVELS } from "./enums.js";

const iso2List = z.array(iso2Code).max(250).default([]);
const textList = z.array(z.string().trim().min(1).max(160)).max(100).default([]);

export const eligibilitySchema = z
  .strictObject({
    levels: z.array(z.enum(EDUCATION_LEVELS)).min(1).max(EDUCATION_LEVELS.length),
    citizenship_in: iso2List,
    citizenship_not_in: iso2List,
    residency_in: iso2List,
    study_countries: iso2List,
    institutions: textList,
    disciplines: textList,
    min_gpa: gpaValue.default(null),
    gpa_scale: gpaValue.default(null),
    age_min: z.number().int().min(10).max(100).nullable().default(null),
    age_max: z.number().int().min(10).max(100).nullable().default(null),
    need_based: z.boolean().nullable().default(null),
    merit_based: z.boolean().nullable().default(null),
    tags_required: textList,
    tags_any: textList,
    language: z.array(z.string().trim().min(2).max(35)).max(20).default([]),
    notes: z.string().trim().max(1000).nullable().default(null),
  })
  .refine(
    (value) => value.age_min === null || value.age_max === null || value.age_min <= value.age_max,
    { message: "age_min must not exceed age_max", path: ["age_min"] },
  )
  .refine(
    (value) => value.min_gpa === null || value.gpa_scale === null || value.min_gpa <= value.gpa_scale,
    { message: "min_gpa must not exceed gpa_scale", path: ["min_gpa"] },
  );

export type Eligibility = z.infer<typeof eligibilitySchema>;

/** A blank eligibility block used when a source states nothing verifiable. */
export function unknownEligibility(levels: Eligibility["levels"]): Eligibility {
  return eligibilitySchema.parse({ levels });
}
