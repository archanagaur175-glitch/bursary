/**
 * Scholarship seed loader.
 *
 * Reads `seeds/scholarships.json` (produced only by the validation CLI), then
 * upserts the scholarship, replaces its eligibility block and rewrites its
 * evidence rows. Canonical URL, hash and fingerprint come from the pure helpers
 * in `normalize.ts`.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { seedDatasetSchema, type SeedScholarship } from "@bursary/schema";
import { count, eq, inArray } from "drizzle-orm";

import {
  countries,
  institutions,
  scholarshipEligibility,
  scholarshipEvidence,
  scholarships,
} from "../schema/index.js";
import type { SeedDatabase } from "./taxonomy.js";
import { canonicalHash, fingerprintOf, normalizeUrl, normalizeForFingerprint } from "./normalize.js";

export type ScholarshipSeedCounts = {
  read: number;
  written: number;
  withInstitution: number;
  withSource: number;
};

export async function readScholarshipSeeds(seedsDir: string): Promise<SeedScholarship[]> {
  const raw = JSON.parse(await readFile(join(seedsDir, "scholarships.json"), "utf8")) as unknown;
  return seedDatasetSchema.parse(raw);
}

function institutionKey(name: string): string {
  return normalizeForFingerprint(name);
}

export async function loadScholarships(
  db: SeedDatabase,
  seedsDir: string,
): Promise<ScholarshipSeedCounts> {
  const seeds = await readScholarshipSeeds(seedsDir);
  await assertCountriesExist(db, seeds);

  const institutionRows = await db
    .select({ id: institutions.id, name: institutions.name })
    .from(institutions);

  const institutionByName = new Map(
    institutionRows.map((row) => [institutionKey(row.name), row.id]),
  );

  let withInstitution = 0;

  for (const seed of seeds) {
    const institutionId = findInstitutionId(seed, institutionByName);
    if (institutionId) withInstitution += 1;

    const values = {
      slug: seed.slug,
      title: seed.title,
      summary: seed.summary,
      provider_name: seed.provider_name,
      provider_country: seed.provider_country,
      provider_url: seed.provider_url,
      provider_institution_id: institutionId,
      source_url: seed.source_url,
      apply_url: seed.apply_url,
      award_type: seed.award_type,
      amount_min: seed.amount_min === null ? null : Math.round(seed.amount_min),
      amount_max: seed.amount_max === null ? null : Math.round(seed.amount_max),
      currency: seed.currency,
      value_text: seed.value_text,
      awards_count: seed.awards_count,
      effort: seed.effort,
      effort_hours_est: seed.effort_hours_est,
      status: seed.status,
      recurrence: seed.recurrence,
      next_deadline: seed.next_deadline,
      confidence: seed.confidence,
      last_verified_at: seed.last_verified_at,
      canonical_url: normalizeUrl(seed.source_url),
      canonical_hash: canonicalHash(seed.source_url),
      fingerprint: fingerprintOf({
        title: seed.title,
        provider_name: seed.provider_name,
        provider_country: seed.provider_country,
      }),
      updated_at: new Date(),
    };

    const [row] = await db
      .insert(scholarships)
      .values(values)
      .onConflictDoUpdate({ target: scholarships.slug, set: values })
      .returning({ id: scholarships.id });

    if (!row) throw new Error(`Upsert returned no row for ${seed.slug}`);

    await db
      .delete(scholarshipEligibility)
      .where(eq(scholarshipEligibility.scholarship_id, row.id));
    await db.delete(scholarshipEvidence).where(eq(scholarshipEvidence.scholarship_id, row.id));

    await db.insert(scholarshipEligibility).values({
      scholarship_id: row.id,
      levels: seed.eligibility.levels,
      citizenship_in: seed.eligibility.citizenship_in,
      citizenship_not_in: seed.eligibility.citizenship_not_in,
      residency_in: seed.eligibility.residency_in,
      study_countries: seed.eligibility.study_countries,
      institutions: seed.eligibility.institutions,
      disciplines: seed.eligibility.disciplines,
      min_gpa: seed.eligibility.min_gpa,
      gpa_scale: seed.eligibility.gpa_scale,
      age_min: seed.eligibility.age_min,
      age_max: seed.eligibility.age_max,
      need_based: seed.eligibility.need_based,
      merit_based: seed.eligibility.merit_based,
      tags_required: seed.eligibility.tags_required,
      tags_any: seed.eligibility.tags_any,
      language: seed.eligibility.language,
      notes: seed.eligibility.notes,
    });

    const evidenceRows = Object.entries(seed.evidence).map(([field_path, snippet]) => ({
      scholarship_id: row.id,
      field_path,
      snippet,
      source_url: seed.source_url,
      content_hash: null,
    }));

    if (evidenceRows.length > 0) {
      await db.insert(scholarshipEvidence).values(evidenceRows);
    }
  }

  return {
    read: seeds.length,
    written: seeds.length,
    withInstitution,
    withSource: 0,
  };
}

function findInstitutionId(
  seed: SeedScholarship,
  byName: Map<string, string>,
): string | null {
  const direct = byName.get(institutionKey(seed.provider_name));
  if (direct) return direct;

  for (const [name, id] of byName) {
    if (name.length > 3 && institutionKey(seed.provider_name).includes(name)) return id;
  }

  return null;
}

async function assertCountriesExist(db: SeedDatabase, seeds: SeedScholarship[]): Promise<void> {
  const codes = [...new Set(seeds.map((seed) => seed.provider_country))];
  const found = await db
    .select({ code: countries.code })
    .from(countries)
    .where(inArray(countries.code, codes));

  const known = new Set(found.map((row) => row.code));
  const missing = codes.filter((code) => !known.has(code));
  if (missing.length > 0) {
    throw new Error(`Seed records reference unseeded countries: ${missing.join(", ")}`);
  }
}

/** Counts used by the CLI to prove the load landed. */
export async function countScholarships(db: SeedDatabase): Promise<{
  scholarships: number;
  evidence: number;
  eligibility: number;
}> {
  const [scholarshipRows, evidenceRows, eligibilityRows] = await Promise.all([
    db.select({ value: count() }).from(scholarships),
    db.select({ value: count() }).from(scholarshipEvidence),
    db.select({ value: count() }).from(scholarshipEligibility),
  ]);

  return {
    scholarships: Number(scholarshipRows[0]?.value ?? 0),
    evidence: Number(evidenceRows[0]?.value ?? 0),
    eligibility: Number(eligibilityRows[0]?.value ?? 0),
  };
}
