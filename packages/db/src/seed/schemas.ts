/**
 * Zod contracts for the static taxonomy files in `seeds/`.
 *
 * These describe seed rows, not domain objects, so they live with the loader.
 * `countries` and `institutions` rows are also checked against each other:
 * every institution country must exist in the country seed.
 */
import { z } from "zod";

import { httpUrl, iso2Code, iso3Code } from "@bursary/schema";

export const countrySeedSchema = z.strictObject({
  code: iso2Code,
  alpha3: iso3Code,
  name: z.string().trim().min(1).max(160),
  region: z.string().trim().min(1).max(120).nullable(),
  subregion: z.string().trim().min(1).max(120).nullable(),
  is_active: z.boolean().default(true),
});

export const disciplineSeedSchema = z.strictObject({
  code: z.string().regex(/^\d{2}$/, "Expected a two-digit ISCED-F code"),
  name: z.string().trim().min(1).max(160),
  broad_code: z.string().regex(/^\d{2}$/),
  broad_name: z.string().trim().min(1).max(160),
});

export const institutionSeedSchema = z.strictObject({
  ror_id: z
    .string()
    .regex(/^https:\/\/ror\.org\/[a-z0-9]{9}$/, "Expected a resolvable ROR ID URL")
    .nullable(),
  name: z.string().trim().min(1).max(300),
  country_code: iso2Code,
  homepage_url: httpUrl.nullable(),
});

export type CountrySeed = z.infer<typeof countrySeedSchema>;
export type DisciplineSeed = z.infer<typeof disciplineSeedSchema>;
export type InstitutionSeed = z.infer<typeof institutionSeedSchema>;

export const countrySeedListSchema = z
  .array(countrySeedSchema)
  .min(1)
  .refine((rows) => new Set(rows.map((row) => row.code)).size === rows.length, {
    message: "Country codes must be unique",
  })
  .refine((rows) => new Set(rows.map((row) => row.alpha3)).size === rows.length, {
    message: "Alpha-3 codes must be unique",
  });

export const disciplineSeedListSchema = z
  .array(disciplineSeedSchema)
  .min(1)
  .refine((rows) => new Set(rows.map((row) => row.code)).size === rows.length, {
    message: "Discipline codes must be unique",
  });

export const institutionSeedListSchema = z
  .array(institutionSeedSchema)
  .min(1)
  .refine((rows) => new Set(rows.map((row) => row.ror_id)).size === rows.length, {
    message: "ROR identifiers must be unique",
  });

/** Institutions may only reference countries that the country seed defines. */
export function assertInstitutionCountries(
  institutions: readonly InstitutionSeed[],
  countries: readonly CountrySeed[],
): void {
  const known = new Set(countries.map((row) => row.code));
  const unknown = institutions
    .map((row) => row.country_code)
    .filter((code) => !known.has(code));

  if (unknown.length > 0) {
    throw new Error(`Institution countries missing from countries.json: ${[...new Set(unknown)].join(", ")}`);
  }
}
