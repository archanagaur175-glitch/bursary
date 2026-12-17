/**
 * Reads and writes the signed-in applicant's profile row.
 *
 * `saveProfile` is a full replace, not a patch: the onboarding form submits
 * every field it knows, so a field the applicant cleared must be stored as
 * null rather than kept from an earlier visit. Only `created_at` survives an
 * update; `updated_at` is stamped on every write.
 *
 * The row is mapped to the shared `profileSchema` on the way out, so a column
 * that drifts from the contract fails here instead of reaching a render.
 */
import { eq, sql } from "drizzle-orm";

import { profiles } from "@bursary/db";
import {
  profileInputSchema,
  profileSchema,
  type Profile,
  type ProfileInputDraft,
} from "@bursary/schema";

import type { ServerDatabase } from "../db/server";

type ProfileRow = typeof profiles.$inferSelect;

function toProfile(row: ProfileRow): Profile {
  return profileSchema.parse({
    userId: row.user_id,
    educationLevel: row.education_level,
    citizenship: row.citizenship,
    residency: row.residency,
    studyCountries: row.study_countries,
    disciplines: row.disciplines,
    institutions: row.institutions,
    studyLanguages: row.study_languages,
    gpa: row.gpa,
    gpaScale: row.gpa_scale,
    age: row.age,
    needBased: row.need_based,
    languageTests: row.language_tests,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  });
}

export async function loadProfile(db: ServerDatabase, userId: string): Promise<Profile | null> {
  const rows = await db.select().from(profiles).where(eq(profiles.user_id, userId)).limit(1);
  const row = rows[0];
  return row ? toProfile(row) : null;
}

export async function saveProfile(
  db: ServerDatabase,
  userId: string,
  input: ProfileInputDraft,
): Promise<Profile> {
  const id = userId.trim();
  if (!id) throw new Error("saveProfile needs a user id");

  const parsed = profileInputSchema.parse(input);
  const values = {
    education_level: parsed.educationLevel,
    citizenship: parsed.citizenship,
    residency: parsed.residency,
    study_countries: parsed.studyCountries,
    disciplines: parsed.disciplines,
    institutions: parsed.institutions,
    study_languages: parsed.studyLanguages,
    gpa: parsed.gpa,
    gpa_scale: parsed.gpaScale,
    age: parsed.age,
    need_based: parsed.needBased,
    language_tests: parsed.languageTests,
  };

  const rows = await db
    .insert(profiles)
    .values({ user_id: id, ...values })
    .onConflictDoUpdate({
      target: profiles.user_id,
      set: { ...values, updated_at: sql`now()` },
    })
    .returning();

  const row = rows[0];
  if (!row) throw new Error("profile upsert returned no row");
  return toProfile(row);
}
