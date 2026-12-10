"use client";

import type { ScholarshipFilter } from "@bursary/schema";

import { activeFilters, CLEARED_FILTERS } from "../search/active";
import { patchFilter } from "../search/url";
import { Button } from "../ui/button";
import { useFilterNavigation } from "./use-filter-navigation";

/**
 * Every active filter as a removable chip. The list is derived from the
 * filter, so a value the rail cannot show (a saved link with a currency, say)
 * is still visible and still removable.
 */
export function ActiveFilterBar({ filter }: { filter: ScholarshipFilter }) {
  const { go, pending } = useFilterNavigation();
  const items = activeFilters(filter);

  if (items.length === 0) return null;

  return (
    <div
      role="group"
      aria-label="Active filters"
      aria-busy={pending}
      className="flex flex-wrap items-center gap-2"
    >
      <span className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">Active</span>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => go(patchFilter(filter, item.clear))}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-sm text-ink transition-colors hover:border-line-strong"
        >
          <span className="text-ink-muted">{item.facet}:</span>
          <span>{item.label}</span>
          <span aria-hidden="true" className="text-base leading-none">
            ×
          </span>
          <span className="sr-only">Remove filter</span>
        </button>
      ))}
      <Button variant="ghost" size="sm" onClick={() => go(patchFilter(filter, CLEARED_FILTERS))}>
        Clear all
      </Button>
    </div>
  );
}
