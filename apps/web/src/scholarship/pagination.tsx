import Link from "next/link";

import type { ScholarshipFilter } from "@bursary/schema";

import { serializeFilter } from "../search/url";

/** A link to one page, carrying the whole filter plus the page number. */
function hrefFor(filter: ScholarshipFilter, page: number): string {
  const query = serializeFilter({ ...filter, page });
  return query ? `/?${query}` : "/";
}

const linkClass =
  "inline-flex h-8 items-center rounded-sm border border-line-strong bg-surface px-3 text-sm text-ink no-underline hover:bg-surface-sunken";

/**
 * Previous/next pagination, rendered only when there is more than one page.
 * The page number is part of the URL, so every link is shareable and the back
 * button walks pages. Out-of-range page numbers clamp to the real last page so
 * a hand-edited link never shows an impossible position.
 */
export function Pagination({
  filter,
  pageCount,
}: {
  readonly filter: ScholarshipFilter;
  readonly pageCount: number;
}) {
  if (pageCount <= 1) return null;

  const page = Math.min(filter.page, pageCount);
  const previous = page > 1 ? hrefFor(filter, page - 1) : null;
  const next = page < pageCount ? hrefFor(filter, page + 1) : null;

  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4"
    >
      {previous ? (
        <Link href={previous} rel="prev" className={linkClass}>
          Previous
        </Link>
      ) : (
        <span aria-disabled="true" className="text-sm text-ink-muted">
          Previous
        </span>
      )}
      <p className="text-sm text-ink-muted">
        Page {page} of {pageCount}
      </p>
      {next ? (
        <Link href={next} rel="next" className={linkClass}>
          Next
        </Link>
      ) : (
        <span aria-disabled="true" className="text-sm text-ink-muted">
          Next
        </span>
      )}
    </nav>
  );
}
