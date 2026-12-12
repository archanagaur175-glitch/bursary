/**
 * The active filter bar's content, derived from the filter alone.
 *
 * Each entry carries the exact patch that removes it, so the bar cannot drift
 * from the filter it describes and the same function serves the tests and the
 * UI.
 */
import type { ScholarshipFilter } from "@bursary/schema";

import {
  AWARD_TYPE_LABELS,
  countryName,
  EFFORT_LABELS,
  formatAmountRange,
  formatDate,
  LEVEL_LABELS,
  RECURRENCE_LABELS,
  STATUS_LABELS,
} from "./labels";

export interface ActiveFilter {
  readonly id: string;
  /** The group name shown before the value. */
  readonly facet: string;
  readonly label: string;
  /** Applying this patch removes exactly this one filter. */
  readonly clear: Partial<ScholarshipFilter>;
}

export function activeFilters(filter: ScholarshipFilter): ActiveFilter[] {
  const items: ActiveFilter[] = [];

  if (filter.q) {
    items.push({ id: "q", facet: "Search", label: `“${filter.q}”`, clear: { q: "" } });
  }

  for (const value of filter.levels) {
    items.push({
      id: `level:${value}`,
      facet: "Level",
      label: LEVEL_LABELS[value],
      clear: { levels: filter.levels.filter((entry) => entry !== value) },
    });
  }

  for (const value of filter.studyCountries) {
    items.push({
      id: `country:${value}`,
      facet: "Study in",
      label: countryName(value),
      clear: { studyCountries: filter.studyCountries.filter((entry) => entry !== value) },
    });
  }

  if (filter.citizenship) {
    items.push({
      id: `citizen:${filter.citizenship}`,
      facet: "Citizen of",
      label: countryName(filter.citizenship),
      clear: { citizenship: null },
    });
  }

  for (const value of filter.disciplines) {
    items.push({
      id: `discipline:${value}`,
      facet: "Field",
      label: value,
      clear: { disciplines: filter.disciplines.filter((entry) => entry !== value) },
    });
  }

  for (const value of filter.institutions) {
    items.push({
      id: `institution:${value}`,
      facet: "Institution",
      label: value,
      clear: { institutions: filter.institutions.filter((entry) => entry !== value) },
    });
  }

  for (const value of filter.awardTypes) {
    items.push({
      id: `awardType:${value}`,
      facet: "Award",
      label: AWARD_TYPE_LABELS[value],
      clear: { awardTypes: filter.awardTypes.filter((entry) => entry !== value) },
    });
  }

  for (const value of filter.effort) {
    items.push({
      id: `effort:${value}`,
      facet: "Effort",
      label: EFFORT_LABELS[value],
      clear: { effort: filter.effort.filter((entry) => entry !== value) },
    });
  }

  for (const value of filter.status) {
    items.push({
      id: `status:${value}`,
      facet: "Status",
      label: STATUS_LABELS[value],
      clear: { status: filter.status.filter((entry) => entry !== value) },
    });
  }

  for (const value of filter.recurrence) {
    items.push({
      id: `recurrence:${value}`,
      facet: "Repeats",
      label: RECURRENCE_LABELS[value],
      clear: { recurrence: filter.recurrence.filter((entry) => entry !== value) },
    });
  }

  if (filter.amountMin !== null || filter.amountMax !== null) {
    items.push({
      id: "amount",
      facet: "Amount",
      label: formatAmountRange(filter.amountMin, filter.amountMax, filter.currency),
      clear: { amountMin: null, amountMax: null },
    });
  } else if (filter.currency) {
    items.push({
      id: "currency",
      facet: "Currency",
      label: filter.currency,
      clear: { currency: null },
    });
  }

  if (filter.deadlineBefore) {
    items.push({
      id: "deadline",
      facet: "Deadline",
      label: `by ${formatDate(filter.deadlineBefore)}`,
      clear: { deadlineBefore: null },
    });
  }

  if (!filter.includeUnknown) {
    items.push({
      id: "unknown",
      facet: "Unknown values",
      label: "Excluded",
      clear: { includeUnknown: true },
    });
  }

  return items;
}

export function activeFilterCount(filter: ScholarshipFilter): number {
  return activeFilters(filter).length;
}

/**
 * The "clear all" patch. It resets filters only: the sort, page size and any
 * other display choice are not filters and should survive a clear.
 */
export const CLEARED_FILTERS = {
  q: "",
  levels: [],
  studyCountries: [],
  citizenship: null,
  disciplines: [],
  institutions: [],
  awardTypes: [],
  effort: [],
  status: [],
  recurrence: [],
  currency: null,
  amountMin: null,
  amountMax: null,
  deadlineBefore: null,
  includeUnknown: true,
} satisfies Partial<ScholarshipFilter>;
