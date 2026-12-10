/**
 * Reads one scholarship with its eligibility block and evidence quotes.
 *
 * The drawer and the full page share this loader, so the two views can never
 * disagree. A missing or soft-deleted slug is `null`, which the routes turn
 * into a 404 instead of an empty drawer.
 */
import { and, asc, eq, isNull } from "drizzle-orm";

import {
  scholarshipEligibility as eligibility,
  scholarshipEvidence as evidence,
  scholarships,
} from "@bursary/db";
import type { AwardType, EffortLevel, Recurrence, ScholarshipStatus } from "@bursary/schema";

import type { SearchDatabase } from "../search/query";
import type { ScholarshipDetail } from "./detail";

export async function loadScholarshipDetail(
  db: SearchDatabase,
  slug: string,
): Promise<ScholarshipDetail | null> {
  const [row] = await db
    .select({
      id: scholarships.id,
      slug: scholarships.slug,
      title: scholarships.title,
      summary: scholarships.summary,
      providerName: scholarships.provider_name,
      providerCountry: scholarships.provider_country,
      providerUrl: scholarships.provider_url,
      sourceUrl: scholarships.source_url,
      applyUrl: scholarships.apply_url,
      awardType: scholarships.award_type,
      amountMin: scholarships.amount_min,
      amountMax: scholarships.amount_max,
      currency: scholarships.currency,
      awardsCount: scholarships.awards_count,
      effort: scholarships.effort,
      effortHoursEst: scholarships.effort_hours_est,
      status: scholarships.status,
      recurrence: scholarships.recurrence,
      nextDeadline: scholarships.next_deadline,
      confidence: scholarships.confidence,
      lastVerifiedAt: scholarships.last_verified_at,
    })
    .from(scholarships)
    .where(and(eq(scholarships.slug, slug), isNull(scholarships.deleted_at)))
    .limit(1);

  if (!row) return null;

  const [eligibilityRow] = await db
    .select()
    .from(eligibility)
    .where(eq(eligibility.scholarship_id, row.id))
    .limit(1);

  const quotes = await db
    .select({
      fieldPath: evidence.field_path,
      snippet: evidence.snippet,
      sourceUrl: evidence.source_url,
    })
    .from(evidence)
    .where(eq(evidence.scholarship_id, row.id))
    .orderBy(asc(evidence.field_path));

  return {
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    providerName: row.providerName,
    providerCountry: row.providerCountry,
    providerUrl: row.providerUrl,
    sourceUrl: row.sourceUrl,
    applyUrl: row.applyUrl,
    awardType: row.awardType as AwardType,
    amountMin: row.amountMin,
    amountMax: row.amountMax,
    currency: row.currency,
    awardsCount: row.awardsCount,
    effort: row.effort as EffortLevel,
    effortHoursEst: row.effortHoursEst,
    status: row.status as ScholarshipStatus,
    recurrence: row.recurrence as Recurrence,
    nextDeadline: row.nextDeadline,
    confidence: row.confidence,
    lastVerifiedAt: row.lastVerifiedAt,
    levels: eligibilityRow?.levels ?? [],
    citizenshipIn: eligibilityRow?.citizenship_in ?? [],
    citizenshipNotIn: eligibilityRow?.citizenship_not_in ?? [],
    residencyIn: eligibilityRow?.residency_in ?? [],
    studyCountries: eligibilityRow?.study_countries ?? [],
    institutions: eligibilityRow?.institutions ?? [],
    disciplines: eligibilityRow?.disciplines ?? [],
    minGpa: eligibilityRow?.min_gpa ?? null,
    gpaScale: eligibilityRow?.gpa_scale ?? null,
    ageMin: eligibilityRow?.age_min ?? null,
    ageMax: eligibilityRow?.age_max ?? null,
    needBased: eligibilityRow?.need_based ?? null,
    meritBased: eligibilityRow?.merit_based ?? null,
    language: eligibilityRow?.language ?? [],
    notes: eligibilityRow?.notes ?? null,
    evidence: quotes,
  };
}
