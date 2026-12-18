/**
 * The applicant profile contract.
 *
 * One row per Better Auth user. Every field is optional because an applicant
 * may answer only part of the 60-second onboarding, and `null` means "not
 * stated" — never zero and never a guess. The database stores the same fields
 * in `profiles` (snake_case); this module is the shared shape the form, the
 * savers and P3-T03's matcher all agree on.
 */
import { z } from "./zod.js";

import { gpaValue, iso2Code } from "./common.js";
import { EDUCATION_LEVELS, STUDY_LANGUAGES } from "./enums.js";

const languageTestKey = z.string().trim().min(1).max(40);
const profileTextList = z.array(z.string().trim().min(1).max(160)).max(50).default([]);
const studyLanguageList = z.array(z.enum(STUDY_LANGUAGES)).max(50).default([]);

/** Scores as the test reports them (IELTS 7.5, TOEFL 110, Duolingo 120). */
export const languageTestsSchema = z.record(languageTestKey, z.number().finite().min(0).max(2000));

export type LanguageTests = z.infer<typeof languageTestsSchema>;

const profileFields = {
  educationLevel: z.enum(EDUCATION_LEVELS).nullable().default(null),
  citizenship: iso2Code.nullable().default(null),
  residency: iso2Code.nullable().default(null),
  studyCountries: z.array(iso2Code).max(50).default([]),
  disciplines: profileTextList,
  institutions: profileTextList,
  studyLanguages: studyLanguageList,
  gpa: gpaValue.default(null),
  gpaScale: gpaValue.default(null),
  age: z.number().int().min(0).max(120).nullable().default(null),
  needBased: z.boolean().nullable().default(null),
  languageTests: languageTestsSchema.nullable().default(null),
};

const gpaWithinScale = (value: { gpa: number | null; gpaScale: number | null }) =>
  value.gpa === null || value.gpaScale === null || value.gpa <= value.gpaScale;

/**
 * What a form or API call may write. Unknown keys are rejected so a typo cannot
 * silently become a stored field.
 */
export const profileInputSchema = z
  .strictObject(profileFields)
  .refine(gpaWithinScale, { message: "gpa must not exceed gpaScale", path: ["gpa"] });

export type ProfileInput = z.infer<typeof profileInputSchema>;

/** What a caller may hand in: every field optional, defaults applied by the schema. */
export type ProfileInputDraft = z.input<typeof profileInputSchema>;

export const DEFAULT_PROFILE_INPUT: ProfileInput = profileInputSchema.parse({});

/** A stored row. Arrays are nullable in Postgres, so a row can be half-answered. */
export const profileSchema = z
  .strictObject({
    userId: z.string().trim().min(1).max(255),
    ...profileFields,
    studyCountries: z.array(iso2Code).nullable(),
    disciplines: z.array(z.string().trim().min(1).max(160)).nullable(),
    institutions: z.array(z.string().trim().min(1).max(160)).max(50).nullable().default(null),
    studyLanguages: z.array(z.enum(STUDY_LANGUAGES)).max(50).nullable().default(null),
    createdAt: z.iso.datetime({ offset: true }),
    updatedAt: z.iso.datetime({ offset: true }),
  })
  .refine(gpaWithinScale, { message: "gpa must not exceed gpaScale", path: ["gpa"] });

export type Profile = z.infer<typeof profileSchema>;
