/**
 * Turns a validated `ScholarshipFilter` into an ordered, database-agnostic plan.
 *
 * Keeping the decisions here (which clause a facet owns, when unknown matches,
 * when a filter cannot be answered) makes them unit-testable without Postgres;
 * `query.ts` only translates each clause into SQL.
 */
import type {
  AwardType,
  EducationLevel,
  EffortLevel,
  ScholarshipFilter,
  ScholarshipStatus,
} from "@bursary/schema";

export const FACETS = [
  "levels",
  "studyCountries",
  "disciplines",
  "awardTypes",
  "effort",
  "status",
] as const;

export type FacetName = (typeof FACETS)[number];

export type Clause =
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "levels"; readonly values: EducationLevel[] }
  | {
      readonly kind: "studyCountries";
      readonly values: string[];
      readonly includeUnknown: boolean;
    }
  | {
      readonly kind: "disciplines";
      readonly values: string[];
      readonly includeUnknown: boolean;
    }
  | { readonly kind: "awardTypes"; readonly values: AwardType[] }
  | { readonly kind: "effort"; readonly values: EffortLevel[] }
  | { readonly kind: "status"; readonly values: ScholarshipStatus[] }
  | { readonly kind: "citizenship"; readonly code: string }
  | {
      readonly kind: "amount";
      readonly currency: string;
      readonly min: number | null;
      readonly max: number | null;
      readonly includeUnknown: boolean;
    }
  | { readonly kind: "deadline"; readonly before: string; readonly includeUnknown: boolean }
  /** A filter combination that no record can satisfy (amount range without currency). */
  | { readonly kind: "impossible" };

/**
 * `exclude` drops the clause a facet owns, which is what gives each facet its
 * self-excluded count: the other filters stay applied.
 */
export function buildPlan(filter: ScholarshipFilter, exclude?: FacetName): Clause[] {
  const clauses: Clause[] = [];

  if (filter.q) clauses.push({ kind: "text", value: filter.q });

  if (filter.levels.length > 0 && exclude !== "levels") {
    clauses.push({ kind: "levels", values: filter.levels });
  }

  if (filter.studyCountries.length > 0 && exclude !== "studyCountries") {
    clauses.push({
      kind: "studyCountries",
      values: filter.studyCountries,
      includeUnknown: filter.includeUnknown,
    });
  }

  if (filter.disciplines.length > 0 && exclude !== "disciplines") {
    clauses.push({
      kind: "disciplines",
      values: filter.disciplines,
      includeUnknown: filter.includeUnknown,
    });
  }

  if (filter.awardTypes.length > 0 && exclude !== "awardTypes") {
    clauses.push({ kind: "awardTypes", values: filter.awardTypes });
  }

  if (filter.effort.length > 0 && exclude !== "effort") {
    clauses.push({ kind: "effort", values: filter.effort });
  }

  if (filter.status.length > 0 && exclude !== "status") {
    clauses.push({ kind: "status", values: filter.status });
  }

  if (filter.citizenship) {
    clauses.push({ kind: "citizenship", code: filter.citizenship });
  }

  const wantsAmount = filter.amountMin !== null || filter.amountMax !== null;
  if (wantsAmount) {
    if (filter.currency === null) {
      // No implicit FX: the UI must pick a currency before a range means anything.
      clauses.push({ kind: "impossible" });
    } else {
      clauses.push({
        kind: "amount",
        currency: filter.currency,
        min: filter.amountMin,
        max: filter.amountMax,
        includeUnknown: filter.includeUnknown,
      });
    }
  }

  if (filter.deadlineBefore) {
    clauses.push({
      kind: "deadline",
      before: filter.deadlineBefore,
      includeUnknown: filter.includeUnknown,
    });
  }

  return clauses;
}
