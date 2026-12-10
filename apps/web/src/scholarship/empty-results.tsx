import Link from "next/link";

import type { ReactNode } from "react";

import type { ScholarshipFilter } from "@bursary/schema";

import { activeFilterCount, CLEARED_FILTERS } from "../search/active";
import { patchFilter, serializeFilter } from "../search/url";

function hrefFor(filter: ScholarshipFilter): string {
  const query = serializeFilter(filter);
  return query ? `/?${query}` : "/";
}

const linkClass = "mt-3 inline-block text-sm font-medium text-accent";

function Panel({ children }: { readonly children: ReactNode }) {
  return (
    <div className="mt-4 rounded-md border border-line bg-surface p-6 text-ink">{children}</div>
  );
}

/**
 * The database could not be reached. The page says so and guesses nothing:
 * an outage is not an empty catalogue, and the two must never look alike.
 */
export function ResultsUnavailable() {
  return (
    <Panel>
      <h2 className="text-lg font-semibold">Search is unavailable</h2>
      <p className="mt-2 text-sm text-ink-muted">
        The scholarship database cannot be reached right now. Nothing was guessed; try again once
        the connection is restored.
      </p>
    </Panel>
  );
}

/**
 * Zero rows on the page, with the reason stated. A search that found nothing,
 * a filter that excluded everything, an empty catalogue and a page number past
 * the end are different facts, and each one gets its own heading and its own
 * way forward.
 */
export function EmptyResults({
  filter,
  total,
}: {
  readonly filter: ScholarshipFilter;
  readonly total: number;
}) {
  const filters = activeFilterCount(filter);
  const clearAll = hrefFor(patchFilter(filter, CLEARED_FILTERS));

  if (total > 0) {
    return (
      <Panel>
        <h2 className="text-lg font-semibold">That page is past the end</h2>
        <p className="mt-2 text-sm text-ink-muted">
          The filter still matches {total} {total === 1 ? "award" : "awards"}, but this page number
          is beyond the last one. Start again from the first page.
        </p>
        <Link href={hrefFor({ ...filter, page: 1 })} className={linkClass}>
          Go to page 1
        </Link>
      </Panel>
    );
  }

  if (filter.q) {
    return (
      <Panel>
        <h2 className="text-lg font-semibold">No awards match “{filter.q}”</h2>
        <p className="mt-2 text-sm text-ink-muted">
          The search reads titles, providers and summaries. Try fewer words, or clear the search to
          browse the catalogue.
        </p>
        <Link href={hrefFor(patchFilter(filter, { q: "" }))} className={linkClass}>
          Clear search
        </Link>
        {filters > 1 && (
          <Link href={clearAll} className={`${linkClass} ml-4`}>
            Clear all filters
          </Link>
        )}
      </Panel>
    );
  }

  if (filters > 0) {
    return (
      <Panel>
        <h2 className="text-lg font-semibold">No awards match these filters</h2>
        <p className="mt-2 text-sm text-ink-muted">
          Every value is checked against the verified catalogue, so an unknown detail is never
          treated as a match. Removing a filter widens the search; nothing was guessed to fill the
          gap.
        </p>
        <Link href={clearAll} className={linkClass}>
          Clear all filters
        </Link>
      </Panel>
    );
  }

  return (
    <Panel>
      <h2 className="text-lg font-semibold">The catalogue is empty</h2>
      <p className="mt-2 text-sm text-ink-muted">
        New awards arrive through the sourcing pipeline, and only records whose provider page was
        verified are listed. Nothing is shown that has not been checked.
      </p>
    </Panel>
  );
}
