"use client";

import { useEffect, useRef, useState } from "react";

import type { FacetCounts, ScholarshipFilter } from "@bursary/schema";

import { activeFilterCount } from "../search/active";
import { Button } from "../ui/button";
import { FilterIcon } from "../ui/icons";
import { FilterRail } from "./filter-rail";

export interface FilterSheetProps {
  readonly filter: ScholarshipFilter;
  readonly facets: FacetCounts;
  readonly total: number;
}

/**
 * Filters on a narrow screen: one trigger and a native modal sheet.
 *
 * The rail is the same component as the desktop column, so the two cannot
 * drift, and the sheet's IDs are prefixed because both copies live in the DOM
 * at once. A native `<dialog>` supplies Escape, focus trapping and the inert
 * background; choosing a filter navigates the URL (D029) and the sheet stays
 * open so several facets can be set in one visit.
 */
export function FilterSheet({ filter, facets, total }: FilterSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(filter);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    else if (!open && element.open) element.close();
  }, [open]);

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        className="mb-3 lg:hidden"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="filter-sheet"
        aria-label={count > 0 ? `Filters, ${count} active` : "Filters"}
        onClick={() => setOpen(true)}
      >
        <FilterIcon />
        Filters
        {count > 0 && (
          <span
            aria-hidden="true"
            className="rounded-full bg-accent px-1.5 text-xs tabular-nums text-on-accent"
          >
            {count}
          </span>
        )}
      </Button>

      <dialog
        id="filter-sheet"
        ref={dialog}
        aria-labelledby="filter-sheet-title"
        data-motion="sheet"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        className="m-0 mt-auto h-[85dvh] max-h-none w-full max-w-none rounded-t-xl border-t border-line bg-paper p-0 text-ink backdrop:bg-black/40"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
            <h2 id="filter-sheet-title" className="text-lg font-semibold text-ink">
              Filters
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => dialog.current?.close()}
              aria-label="Close filters"
            >
              Close
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <FilterRail filter={filter} facets={facets} idPrefix="sheet-" />
          </div>
          <div className="border-t border-line px-5 py-3">
            <Button className="w-full" onClick={() => dialog.current?.close()}>
              Show {total} {total === 1 ? "scholarship" : "scholarships"}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
