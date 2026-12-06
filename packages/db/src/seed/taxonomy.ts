/**
 * Loader for the static taxonomy seeds: countries, disciplines and institutions.
 *
 * The files are validated with Zod before a single row is written, and every
 * write is an upsert, so running the loader twice leaves the same state. A
 * country that disappears from the file is deactivated rather than deleted:
 * scholarships reference it by ISO code.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { count, notInArray, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import type * as schema from "../schema/index.js";
import { countries, disciplines, institutions } from "../schema/index.js";
import {
  assertInstitutionCountries,
  countrySeedListSchema,
  disciplineSeedListSchema,
  institutionSeedListSchema,
  type CountrySeed,
  type DisciplineSeed,
  type InstitutionSeed,
} from "./schemas.js";

export type SeedDatabase = PostgresJsDatabase<typeof schema>;

export const defaultSeedsDir = fileURLToPath(new URL("../../seeds/", import.meta.url));

async function readJson(path: string): Promise<unknown> {
  const text = await readFile(path, "utf8");
  return JSON.parse(text) as unknown;
}

export async function readTaxonomySeeds(seedsDir: string = defaultSeedsDir): Promise<{
  countries: CountrySeed[];
  disciplines: DisciplineSeed[];
  institutions: InstitutionSeed[];
}> {
  const [countryRows, disciplineRows, institutionRows] = await Promise.all([
    readJson(join(seedsDir, "countries.json")),
    readJson(join(seedsDir, "disciplines.json")),
    readJson(join(seedsDir, "institutions.json")),
  ]);

  const parsedCountries = countrySeedListSchema.parse(countryRows);
  const parsedDisciplines = disciplineSeedListSchema.parse(disciplineRows);
  const parsedInstitutions = institutionSeedListSchema.parse(institutionRows);

  assertInstitutionCountries(parsedInstitutions, parsedCountries);

  return {
    countries: parsedCountries,
    disciplines: parsedDisciplines,
    institutions: parsedInstitutions,
  };
}

export type TaxonomySeedCounts = {
  countries: number;
  disciplines: number;
  institutions: number;
};

export async function loadTaxonomy(
  db: SeedDatabase,
  seedsDir: string = defaultSeedsDir,
): Promise<TaxonomySeedCounts> {
  const seeds = await readTaxonomySeeds(seedsDir);

  const activeCodes = seeds.countries.map((row) => row.code);

  await db
    .insert(countries)
    .values(
      seeds.countries.map((row) => ({
        code: row.code,
        alpha3: row.alpha3,
        name: row.name,
        region: row.region,
        subregion: row.subregion,
        is_active: row.is_active,
      })),
    )
    .onConflictDoUpdate({
      target: countries.code,
      set: {
        alpha3: sql`excluded.alpha3`,
        name: sql`excluded.name`,
        region: sql`excluded.region`,
        subregion: sql`excluded.subregion`,
        is_active: sql`excluded.is_active`,
      },
    });

  await db
    .update(countries)
    .set({ is_active: false })
    .where(notInArray(countries.code, activeCodes));

  await db
    .insert(disciplines)
    .values(seeds.disciplines)
    .onConflictDoUpdate({
      target: disciplines.code,
      set: {
        name: sql`excluded.name`,
        broad_code: sql`excluded.broad_code`,
        broad_name: sql`excluded.broad_name`,
      },
    });

  await db
    .insert(institutions)
    .values(
      seeds.institutions.map((row) => ({
        ror_id: row.ror_id,
        name: row.name,
        country_code: row.country_code,
        homepage_url: row.homepage_url,
      })),
    )
    .onConflictDoUpdate({
      target: institutions.ror_id,
      set: {
        name: sql`excluded.name`,
        country_code: sql`excluded.country_code`,
        homepage_url: sql`excluded.homepage_url`,
      },
    });

  return {
    countries: seeds.countries.length,
    disciplines: seeds.disciplines.length,
    institutions: seeds.institutions.length,
  };
}

/** Row counts read back from the database, used by the CLI and the tests. */
export async function countTaxonomy(db: SeedDatabase): Promise<TaxonomySeedCounts> {
  const [countryRows, disciplineRows, institutionRows] = await Promise.all([
    db.select({ value: count() }).from(countries),
    db.select({ value: count() }).from(disciplines),
    db.select({ value: count() }).from(institutions),
  ]);

  return {
    countries: Number(countryRows[0]?.value ?? 0),
    disciplines: Number(disciplineRows[0]?.value ?? 0),
    institutions: Number(institutionRows[0]?.value ?? 0),
  };
}
