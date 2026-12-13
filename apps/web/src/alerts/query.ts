/**
 * The awards a digest may mention: live awards that satisfy the saved filter
 * and were added to the catalogue inside the digest's period.
 *
 * "New" is a fact about `created_at`, not about a deadline: an award that was
 * already listed last week is not new even if its date moved. The filter's own
 * meaning comes from the shared plan (D028), so a saved filter and the page it
 * links to cannot disagree.
 */
import { and, asc, eq, gt, lt, sql } from "drizzle-orm";

import type { createDatabase } from "@bursary/db";
import { scholarshipEligibility as eligibility, scholarships } from "@bursary/db";
import type { DigestItem, ScholarshipFilter } from "@bursary/schema";

import { DIGEST_ITEM_LIMIT, type DigestPeriod } from "./digest";
import { whereFor } from "../search/query";

export type DigestDatabase = ReturnType<typeof createDatabase>["db"];

const DAY = 86_400_000;

function midnight(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

export interface DigestCandidates {
  readonly items: DigestItem[];
  readonly total: number;
}

export async function loadDigestCandidates(
  db: DigestDatabase,
  filter: ScholarshipFilter,
  period: DigestPeriod,
): Promise<DigestCandidates> {
  // The window is exclusive at the start (that instant is the previous digest)
  // and inclusive through the end day.
  const added = and(
    gt(scholarships.created_at, midnight(period.start)),
    lt(scholarships.created_at, new Date(midnight(period.end).getTime() + DAY)),
  );
  const where = and(whereFor(filter), added);

  const counted = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(scholarships)
    .innerJoin(eligibility, eq(eligibility.scholarship_id, scholarships.id))
    .where(where);
  const total = counted[0]?.total ?? 0;

  const rows = await db
    .select({
      slug: scholarships.slug,
      title: scholarships.title,
      providerName: scholarships.provider_name,
      deadline: scholarships.next_deadline,
    })
    .from(scholarships)
    .innerJoin(eligibility, eq(eligibility.scholarship_id, scholarships.id))
    .where(where)
    .orderBy(
      sql`${scholarships.next_deadline} ASC NULLS LAST`,
      asc(scholarships.title),
      asc(scholarships.slug),
    )
    .limit(DIGEST_ITEM_LIMIT);

  return { items: rows, total };
}
