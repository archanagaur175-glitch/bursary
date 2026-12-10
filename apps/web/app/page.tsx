import type { Metadata } from "next";
import Link from "next/link";

import type { EducationLevel, ScholarshipFilter } from "@bursary/schema";

import { ActiveFilterBar } from "@/src/filter/active-filter-bar";
import { FilterRail } from "@/src/filter/filter-rail";
import { activeFilterCount } from "@/src/search/active";
import { formatAmountRange, formatDate, LEVEL_LABELS } from "@/src/search/labels";
import { searchScholarships, type SearchResult } from "@/src/search/query";
import { searchDatabase } from "@/src/search/server";
import { parseFilter, toParams } from "@/src/search/url";

export const metadata: Metadata = {
  title: "Discover scholarships",
  description: "Filter verified scholarships by level, country, field, award type and effort.",
};

interface DiscoverPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function loadResults(filter: ScholarshipFilter): Promise<SearchResult | null> {
  try {
    return await searchScholarships(searchDatabase(), filter);
  } catch (error) {
    // Name only: a driver message can carry the connection string.
    console.error("scholarship search failed:", error instanceof Error ? error.name : "unknown");
    return null;
  }
}

function levelNames(levels: readonly string[]): string {
  return levels.map((level) => LEVEL_LABELS[level as EducationLevel] ?? level).join(", ");
}

export default async function DiscoverPage({ searchParams }: DiscoverPageProps) {
  const filter = parseFilter(toParams(await searchParams));
  const result = await loadResults(filter);

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <h1 className="text-4xl sm:text-5xl">Find a scholarship that fits.</h1>
        <p className="mt-4 text-lg text-ink-muted">
          Every award is traced to the provider&rsquo;s own page. Unknown amounts and deadlines stay
          unknown rather than guessed.
        </p>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[19rem_minmax(0,1fr)]">
        {result === null ? (
          <section
            aria-label="Results"
            className="rounded-md border border-line bg-surface p-6 text-ink"
          >
            <h2 className="text-lg font-semibold">Search is unavailable</h2>
            <p className="mt-2 text-sm text-ink-muted">
              The scholarship database cannot be reached right now. Nothing was guessed; try again
              once the connection is restored.
            </p>
          </section>
        ) : (
          <>
            <FilterRail filter={filter} facets={result.facets} />

            <section aria-label="Results" className="min-w-0">
              <ActiveFilterBar filter={filter} />
              <p aria-live="polite" className="mt-4 text-sm text-ink-muted">
                {result.total} {result.total === 1 ? "scholarship" : "scholarships"}
              </p>

              {result.total === 0 ? (
                <div className="mt-4 rounded-md border border-line bg-surface p-6">
                  <h2 className="text-lg font-semibold">Nothing matches yet</h2>
                  <p className="mt-2 text-sm text-ink-muted">
                    {activeFilterCount(filter) > 0
                      ? "Try removing a filter, or include awards with unknown details."
                      : "The catalogue is empty. New awards arrive through the sourcing pipeline."}
                  </p>
                  {activeFilterCount(filter) > 0 && (
                    <Link href="/" className="mt-3 inline-block text-sm font-medium text-accent">
                      Clear all filters
                    </Link>
                  )}
                </div>
              ) : (
                <ul className="mt-2 divide-y divide-line border-y border-line">
                  {result.rows.map((row) => (
                    <li key={row.slug} className="py-5">
                      <h2 className="text-lg font-semibold text-ink">{row.title}</h2>
                      <p className="mt-1 text-sm text-ink-muted">
                        {row.providerName} · {levelNames(row.levels)}
                      </p>
                      <p className="mt-2 text-sm text-ink">
                        {row.amountMin !== null || row.amountMax !== null
                          ? formatAmountRange(row.amountMin, row.amountMax, row.currency)
                          : "Amount unknown"}
                        {" · "}
                        {row.nextDeadline
                          ? `Closes ${formatDate(row.nextDeadline)}`
                          : "Deadline unknown"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
