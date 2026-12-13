"use client";

import Link from "next/link";

import type {
  AwardType,
  EducationLevel,
  EffortLevel,
  FacetCounts,
  ScholarshipFilter,
  ScholarshipStatus,
} from "@bursary/schema";
import {
  AWARD_TYPES,
  EDUCATION_LEVELS,
  EFFORT_LEVELS,
  SCHOLARSHIP_STATUSES,
} from "@bursary/schema";

import { activeFilterCount, CLEARED_FILTERS } from "../search/active";
import { facetValueLabel } from "../search/labels";
import { patchFilter } from "../search/url";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { SaveFilterDialog } from "./save-filter-dialog";
import { useFilterNavigation } from "./use-filter-navigation";

export interface FacetOption<T extends string> {
  readonly value: T;
  readonly label: string;
  readonly count: number;
}

interface FacetSectionProps<T extends string> {
  readonly id: string;
  readonly title: string;
  readonly options: readonly FacetOption<T>[];
  readonly selected: readonly T[];
  readonly onToggle: (value: T) => void;
}

/** Past this many options the tail folds into a disclosure, not a wall. */
const VISIBLE_OPTIONS = 8;

function toggleValue<T extends string>(values: readonly T[], value: T): T[] {
  return values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value];
}

function OptionList<T extends string>({
  id,
  options,
  selected,
  onToggle,
}: {
  id: string;
  options: readonly FacetOption<T>[];
  selected: readonly T[];
  onToggle: (value: T) => void;
}) {
  return (
    <ul className="mt-2 space-y-1.5">
      {options.map((option) => {
        const checked = selected.includes(option.value);
        return (
          <li key={option.value}>
            <Checkbox
              id={`${id}-${option.value}`}
              checked={checked}
              disabled={option.count === 0 && !checked}
              onChange={() => onToggle(option.value)}
              labelClassName="flex w-full items-baseline justify-between gap-2"
              label={
                <>
                  <span>{option.label}</span>
                  <span className="text-xs tabular-nums text-ink-muted">{option.count}</span>
                </>
              }
            />
          </li>
        );
      })}
    </ul>
  );
}

function FacetSection<T extends string>({
  id,
  title,
  options,
  selected,
  onToggle,
}: FacetSectionProps<T>) {
  const split = options.length > VISIBLE_OPTIONS + 3;
  const head = split ? options.slice(0, VISIBLE_OPTIONS) : options;
  const tail = split ? options.slice(VISIBLE_OPTIONS) : [];

  return (
    <fieldset className="border-t border-line pt-4">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="text-sm font-semibold text-ink">
        {title}
      </p>
      <OptionList id={id} options={head} selected={selected} onToggle={onToggle} />
      {tail.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-sm text-accent">Show {tail.length} more</summary>
          <OptionList id={id} options={tail} selected={selected} onToggle={onToggle} />
        </details>
      )}
    </fieldset>
  );
}

function enumOptions<T extends string>(
  values: readonly T[],
  counts: Record<string, number>,
  facet: Parameters<typeof facetValueLabel>[0],
): FacetOption<T>[] {
  return values.map((value) => ({
    value,
    label: facetValueLabel(facet, value),
    count: counts[value] ?? 0,
  }));
}

/** Values from the data, plus any selected value the data no longer reports. */
function openOptions(
  values: readonly string[],
  counts: Record<string, number>,
  facet: Parameters<typeof facetValueLabel>[0],
): FacetOption<string>[] {
  const keys = [...new Set([...Object.keys(counts), ...values])];
  return keys
    .map((value) => ({ value, label: facetValueLabel(facet, value), count: counts[value] ?? 0 }))
    .sort((left, right) => right.count - left.count || left.label.localeCompare(right.label));
}

export interface FilterRailProps {
  readonly filter: ScholarshipFilter;
  readonly facets: FacetCounts;
  /**
   * Keeps element IDs unique when the same rail is rendered twice (the desktop
   * column and the mobile sheet). Defaults to none.
   */
  readonly idPrefix?: string;
}

export function FilterRail({ filter, facets, idPrefix = "" }: FilterRailProps) {
  const { go, pending } = useFilterNavigation();
  const navigate = (patch: Partial<ScholarshipFilter>) => go(patchFilter(filter, patch));

  const levelOptions = enumOptions<EducationLevel>(EDUCATION_LEVELS, facets.levels, "levels");
  const awardOptions = enumOptions<AwardType>(AWARD_TYPES, facets.awardTypes, "awardTypes");
  const effortOptions = enumOptions<EffortLevel>(EFFORT_LEVELS, facets.effort, "effort");
  const statusOptions = enumOptions<ScholarshipStatus>(
    SCHOLARSHIP_STATUSES,
    facets.status,
    "status",
  );

  return (
    <aside aria-label="Filters" aria-busy={pending} className="space-y-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Filters</h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => go(patchFilter(filter, CLEARED_FILTERS))}
          disabled={activeFilterCount(filter) === 0}
        >
          Clear all
        </Button>
      </div>
      <p role="status" className="text-xs text-ink-muted">
        {pending ? "Updating results…" : ""}
      </p>

      <FacetSection
        id={`${idPrefix}level`}
        title="Study level"
        options={levelOptions}
        selected={filter.levels}
        onToggle={(value) => navigate({ levels: toggleValue(filter.levels, value) })}
      />
      <FacetSection
        id={`${idPrefix}country`}
        title="Study country"
        options={openOptions(filter.studyCountries, facets.studyCountries, "studyCountries")}
        selected={filter.studyCountries}
        onToggle={(value) =>
          navigate({ studyCountries: toggleValue(filter.studyCountries, value) })
        }
      />
      <FacetSection
        id={`${idPrefix}discipline`}
        title="Field of study"
        options={openOptions(filter.disciplines, facets.disciplines, "disciplines")}
        selected={filter.disciplines}
        onToggle={(value) => navigate({ disciplines: toggleValue(filter.disciplines, value) })}
      />
      <FacetSection
        id={`${idPrefix}award-type`}
        title="Award type"
        options={awardOptions}
        selected={filter.awardTypes}
        onToggle={(value) => navigate({ awardTypes: toggleValue(filter.awardTypes, value) })}
      />
      <FacetSection
        id={`${idPrefix}effort`}
        title="Effort"
        options={effortOptions}
        selected={filter.effort}
        onToggle={(value) => navigate({ effort: toggleValue(filter.effort, value) })}
      />
      <FacetSection
        id={`${idPrefix}status`}
        title="Status"
        options={statusOptions}
        selected={filter.status}
        onToggle={(value) => navigate({ status: toggleValue(filter.status, value) })}
      />

      <div className="border-t border-line pt-4">
        <SaveFilterDialog idPrefix={idPrefix} />
        <Link
          href="/filters"
          className="mt-2 block text-center text-sm text-accent no-underline hover:underline"
        >
          Saved filters and alerts
        </Link>
      </div>
    </aside>
  );
}
