import { and, arrayContains, arrayOverlaps, eq, inArray, sql, type SQL } from "drizzle-orm";

import type { createDatabase } from "@bursary/db";
import { scholarshipEligibility as eligibility, scholarships } from "@bursary/db";
import type { FacetCounts, ScholarshipFilter } from "@bursary/schema";

import { buildPlan, FACETS, type Clause, type FacetName } from "./plan";

export type SearchDatabase = ReturnType<typeof createDatabase>["db"];

export interface ScholarshipRow {
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly providerName: string;
  readonly providerCountry: string;
  readonly awardType: string;
  readonly amountMin: number | null;
  readonly amountMax: number | null;
  readonly currency: string | null;
  readonly valueText: string | null;
  readonly effort: string | null;
  readonly status: string;
  readonly nextDeadline: string | null;
  readonly confidence: number;
  readonly lastVerifiedAt: string | null;
  readonly levels: string[];
  readonly studyCountries: string[];
}

export interface SearchResult {
  readonly total: number;
  readonly pageCount: number;
  readonly facets: FacetCounts;
  readonly rows: ScholarshipRow[];
}

function textPattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}

function clauseSql(clause: Clause): SQL {
  switch (clause.kind) {
    case "text": {
      const pattern = textPattern(clause.value);
      return sql`(${scholarships.search_vector} @@ websearch_to_tsquery('english', ${clause.value}) OR ${scholarships.title} ILIKE ${pattern} OR ${scholarships.provider_name} ILIKE ${pattern})`;
    }
    case "levels":
      return arrayOverlaps(eligibility.levels, clause.values);
    case "studyCountries": {
      const overlap = arrayOverlaps(eligibility.study_countries, clause.values);
      return clause.includeUnknown
        ? sql`(cardinality(${eligibility.study_countries}) = 0 OR ${overlap})`
        : overlap;
    }
    case "disciplines": {
      const overlap = arrayOverlaps(eligibility.disciplines, clause.values);
      return clause.includeUnknown
        ? sql`(cardinality(${eligibility.disciplines}) = 0 OR ${overlap})`
        : overlap;
    }
    case "awardTypes":
      return inArray(scholarships.award_type, clause.values);
    case "effort":
      return inArray(scholarships.effort, clause.values);
    case "status":
      return inArray(scholarships.status, clause.values);
    case "citizenship": {
      const included = arrayContains(eligibility.citizenship_in, [clause.code]);
      const excluded = arrayContains(eligibility.citizenship_not_in, [clause.code]);
      return sql`(cardinality(${eligibility.citizenship_in}) = 0 OR ${included}) AND NOT (${excluded})`;
    }
    case "amount": {
      const parts: SQL[] = [sql`${scholarships.currency} = ${clause.currency}`];
      if (clause.min !== null) parts.push(sql`${scholarships.amount_max} >= ${clause.min}`);
      if (clause.max !== null) parts.push(sql`${scholarships.amount_min} <= ${clause.max}`);
      const bounded = and(...parts) ?? sql`true`;
      if (!clause.includeUnknown) return bounded;
      return sql`(${bounded} OR (${scholarships.amount_min} IS NULL AND ${scholarships.amount_max} IS NULL))`;
    }
    case "deadline": {
      const before = sql`${scholarships.next_deadline} <= ${clause.before}`;
      return clause.includeUnknown
        ? sql`(${before} OR ${scholarships.next_deadline} IS NULL)`
        : before;
    }
    case "impossible":
      return sql`false`;
  }
}

export function whereFor(filter: ScholarshipFilter, exclude?: FacetName): SQL {
  const clauses = buildPlan(filter, exclude).map(clauseSql);
  return and(sql`${scholarships.deleted_at} IS NULL`, ...clauses) ?? sql`true`;
}

const join = sql`"scholarships" INNER JOIN "scholarship_eligibility" ON "scholarship_eligibility"."scholarship_id" = "scholarships"."id"`;

const arrayFacets: Partial<Record<FacetName, SQL>> = {
  levels: sql`${eligibility.levels}`,
  studyCountries: sql`${eligibility.study_countries}`,
  disciplines: sql`${eligibility.disciplines}`,
};

const scalarFacets: Partial<Record<FacetName, SQL>> = {
  awardTypes: sql`${scholarships.award_type}`,
  effort: sql`${scholarships.effort}`,
  status: sql`${scholarships.status}`,
};

interface CountRow {
  readonly value: string | null;
  readonly count: number;
}

const asRows = (result: unknown): CountRow[] => result as CountRow[];

async function facetCounts(
  db: SearchDatabase,
  filter: ScholarshipFilter,
  facet: FacetName,
): Promise<Record<string, number>> {
  const where = whereFor(filter, facet);
  const arrayColumn = arrayFacets[facet];
  const query = arrayColumn
    ? sql`SELECT value::text AS value, count(DISTINCT "scholarships"."id")::int AS count FROM ${join} CROSS JOIN LATERAL unnest(${arrayColumn}) AS value WHERE ${where} GROUP BY value::text`
    : sql`SELECT ${scalarFacets[facet]}::text AS value, count(*)::int AS count FROM ${join} WHERE ${where} GROUP BY 1`;

  const counts: Record<string, number> = {};
  for (const row of asRows(await db.execute(query))) {
    if (row.value !== null) counts[row.value] = row.count;
  }
  return counts;
}

/** Runs the filter, its self-excluded facet counts and the page of rows. */
export async function searchScholarships(
  db: SearchDatabase,
  filter: ScholarshipFilter,
): Promise<SearchResult> {
  const orderBy =
    filter.sort === "amount"
      ? sql`${scholarships.amount_max} DESC NULLS LAST`
      : filter.sort === "effort"
        ? sql`${scholarships.effort} ASC`
        : filter.sort === "newest"
          ? sql`${scholarships.created_at} DESC`
          : filter.sort === "relevance"
            ? sql`${scholarships.confidence} DESC`
            : sql`${scholarships.next_deadline} ASC NULLS LAST`;

  /*
   * Every statement is independent: the total, each self-excluded facet and
   * the page all read the filter, not one another. Starting them together
   * makes the page wait for one database latency instead of three, and the
   * pool is sized (10) above the eight statements a filtered page issues.
   */
  const [totalRows, counts, pageRows] = await Promise.all([
    db.execute(
      sql`SELECT NULL::text AS value, count(*)::int AS count FROM ${join} WHERE ${whereFor(filter)}`,
    ) as Promise<unknown>,
    Promise.all(FACETS.map((facet) => facetCounts(db, filter, facet))),
    db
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
      })
      .from(scholarships)
      .innerJoin(eligibility, eq(eligibility.scholarship_id, scholarships.id))
      .where(whereFor(filter))
      .orderBy(orderBy, scholarships.id)
      .limit(filter.pageSize)
      .offset((filter.page - 1) * filter.pageSize),
  ]);

  const total = asRows(totalRows)[0]?.count ?? 0;
  const facets: FacetCounts = {
    levels: counts[0] ?? {},
    studyCountries: counts[1] ?? {},
    disciplines: counts[2] ?? {},
    awardTypes: counts[3] ?? {},
    effort: counts[4] ?? {},
    status: counts[5] ?? {},
    total,
  };

  return {
    total,
    pageCount: Math.ceil(total / filter.pageSize),
    facets,
    rows: pageRows as ScholarshipRow[],
  };
}
