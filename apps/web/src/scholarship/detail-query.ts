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
  /*
   * The page and the drawer both wait on this loader, so the scholarship with
   * its eligibility and the evidence quotes are read together: the evidence
   * query reaches the record through the slug, and neither statement needs the
   * other's result. One database latency instead of three.
   */
  const [rows, quotes] = await Promise.all([
    db
      .select({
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
        valueText: scholarships.value_text,
        awardsCount: scholarships.awards_count,
        effort: scholarships.effort,
        effortHoursEst: scholarships.effort_hours_est,
        status: scholarships.status,
        recurrence: scholarships.recurrence,
        nextDeadline: scholarships.next_deadline,
        confidence: scholarships.confidence,
        lastVerifiedAt: scholarships.last_verified_at,
        levels: eligibility.levels,
        citizenshipIn: eligibility.citizenship_in,
        citizenshipNotIn: eligibility.citizenship_not_in,
        residencyIn: eligibility.residency_in,
        studyCountries: eligibility.study_countries,
        institutions: eligibility.institutions,
        disciplines: eligibility.disciplines,
        minGpa: eligibility.min_gpa,
        gpaScale: eligibility.gpa_scale,
        ageMin: eligibility.age_min,
        ageMax: eligibility.age_max,
        needBased: eligibility.need_based,
        meritBased: eligibility.merit_based,
        language: eligibility.language,
        notes: eligibility.notes,
      })
      .from(scholarships)
      .leftJoin(eligibility, eq(eligibility.scholarship_id, scholarships.id))
      .where(and(eq(scholarships.slug, slug), isNull(scholarships.deleted_at)))
      .limit(1),
    db
      .select({
        fieldPath: evidence.field_path,
        snippet: evidence.snippet,
        sourceUrl: evidence.source_url,
      })
      .from(evidence)
      .innerJoin(scholarships, eq(scholarships.id, evidence.scholarship_id))
      .where(and(eq(scholarships.slug, slug), isNull(scholarships.deleted_at)))
      .orderBy(asc(evidence.field_path)),
  ]);

  const row = rows[0];
  if (!row) return null;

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
    valueText: row.valueText,
    awardsCount: row.awardsCount,
    effort: row.effort as EffortLevel | null,
    effortHoursEst: row.effortHoursEst,
    status: row.status as ScholarshipStatus,
    recurrence: row.recurrence as Recurrence,
    nextDeadline: row.nextDeadline,
    confidence: row.confidence,
    lastVerifiedAt: row.lastVerifiedAt,
    levels: row.levels ?? [],
    citizenshipIn: row.citizenshipIn ?? [],
    citizenshipNotIn: row.citizenshipNotIn ?? [],
    residencyIn: row.residencyIn ?? [],
    studyCountries: row.studyCountries ?? [],
    institutions: row.institutions ?? [],
    disciplines: row.disciplines ?? [],
    minGpa: row.minGpa ?? null,
    gpaScale: row.gpaScale ?? null,
    ageMin: row.ageMin ?? null,
    ageMax: row.ageMax ?? null,
    needBased: row.needBased ?? null,
    meritBased: row.meritBased ?? null,
    language: row.language ?? [],
    notes: row.notes ?? null,
    evidence: quotes,
  };
}
