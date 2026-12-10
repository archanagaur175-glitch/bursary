"use client";

import { FILTER_SORTS, type ScholarshipFilter } from "@bursary/schema";

import { useFilterNavigation } from "../filter/use-filter-navigation";
import { SORT_LABELS } from "../search/labels";
import { patchFilter } from "../search/url";
import { Select } from "../ui/field-controls";

/** Page sizes are display choices, not filters; they survive "clear all". */
export const PAGE_SIZES = [12, 24, 48] as const;

/**
 * Sort and page-size selects. Both write the canonical URL, so the server
 * re-renders the same page a shared link would produce (D029). An unexpected
 * value from a hand-edited link is kept in the list instead of disappearing.
 */
export function ResultControls({ filter }: { readonly filter: ScholarshipFilter }) {
  const { go, pending } = useFilterNavigation();
  const sizes = [...new Set([...PAGE_SIZES, filter.pageSize])].sort((left, right) => left - right);

  function chooseSort(value: string) {
    const sort = FILTER_SORTS.find((entry) => entry === value);
    if (sort) go(patchFilter(filter, { sort }));
  }

  function chooseSize(value: string) {
    const size = Number(value);
    if (Number.isInteger(size) && size > 0) go(patchFilter(filter, { pageSize: size }));
  }

  return (
    <div aria-busy={pending} className="flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="result-sort" className="text-xs font-medium text-ink-muted">
          Sort
        </label>
        <Select
          id="result-sort"
          className="h-8 w-36 text-sm"
          value={filter.sort}
          onChange={(event) => chooseSort(event.currentTarget.value)}
        >
          {FILTER_SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {SORT_LABELS[sort]}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="result-size" className="text-xs font-medium text-ink-muted">
          Per page
        </label>
        <Select
          id="result-size"
          className="h-8 w-24 text-sm"
          value={filter.pageSize}
          onChange={(event) => chooseSize(event.currentTarget.value)}
        >
          {sizes.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}
