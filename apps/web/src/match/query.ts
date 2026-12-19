/**
 * Loads every live award with the eligibility fields the matcher reads.
 *
 * Ranking happens in process rather than SQL because the score is a product
 * rule (how much an answer is worth, when unknown is not a "no"), and keeping
 * it next to its unit tests is worth one extra read on a catalogue of this
 * size. The query is ordered by `id` so a ranking tie is deterministic even
 * before the title comparison.
 */
import { asc, eq, isNull } from "drizzle-orm";

import { scholarshipEligibility as eligibility, scholarships } from "@bursary/db";

import type { ServerDatabase } from "../db/server";
import type { ScholarshipRow } from "../search/query";

import type { MatchEligibility } from "./evaluate";

export interface MatchCandidate {
  readonly row: ScholarshipRow;
  readonly eligibility: MatchEligibility;
}

export async function loadMatchCandidates(db: ServerDatabase): Promise<MatchCandidate[]> {
  const rows = await db
    .select({
      slug: scholarships.slug,
      title: scholarships.title,
      summary: scholarships.summary,
      providerName: scholarships.provider_name,
      providerCountry: scholarships.provider_country,
      awardType: scholarships.award_type,
      amountMin: scholarships.amount_min,
      amountMax: scholarships.amount_max,
      currency: scholarships.currency,
      valueText: scholarships.value_text,
      effort: scholarships.effort,
      status: scholarships.status,
      nextDeadline: scholarships.next_deadline,
      confidence: scholarships.confidence,
      lastVerifiedAt: scholarships.last_verified_at,
      levels: eligibility.levels,
      studyCountries: eligibility.study_countries,
      citizenshipIn: eligibility.citizenship_in,
      citizenshipNotIn: eligibility.citizenship_not_in,
      residencyIn: eligibility.residency_in,
      disciplines: eligibility.disciplines,
      institutions: eligibility.institutions,
      language: eligibility.language,
      minGpa: eligibility.min_gpa,
      gpaScale: eligibility.gpa_scale,
      ageMin: eligibility.age_min,
      ageMax: eligibility.age_max,
      needBased: eligibility.need_based,
    })
    .from(scholarships)
    .innerJoin(eligibility, eq(eligibility.scholarship_id, scholarships.id))
    .where(isNull(scholarships.deleted_at))
    .orderBy(asc(scholarships.id));

  return rows.map((row) => ({
    row: {
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      providerName: row.providerName,
      providerCountry: row.providerCountry,
      awardType: row.awardType,
      amountMin: row.amountMin,
      amountMax: row.amountMax,
      currency: row.currency,
      valueText: row.valueText,
      effort: row.effort,
      status: row.status,
      nextDeadline: row.nextDeadline,
      confidence: row.confidence,
      lastVerifiedAt: row.lastVerifiedAt,
      levels: row.levels,
      studyCountries: row.studyCountries,
    },
    eligibility: {
      levels: row.levels,
      citizenshipIn: row.citizenshipIn,
      citizenshipNotIn: row.citizenshipNotIn,
      residencyIn: row.residencyIn,
      studyCountries: row.studyCountries,
      disciplines: row.disciplines,
      institutions: row.institutions,
      language: row.language,
      minGpa: row.minGpa,
      gpaScale: row.gpaScale,
      ageMin: row.ageMin,
      ageMax: row.ageMax,
      needBased: row.needBased,
    },
  }));
}
