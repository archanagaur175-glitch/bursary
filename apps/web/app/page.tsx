import type { Metadata } from "next";

import type { ScholarshipFilter } from "@bursary/schema";

import { ActiveFilterBar } from "@/src/filter/active-filter-bar";
import { FilterRail } from "@/src/filter/filter-rail";
import { FilterSheet } from "@/src/filter/filter-sheet";
import { EmptyResults, ResultsUnavailable } from "@/src/scholarship/empty-results";
import { Pagination } from "@/src/scholarship/pagination";
import { ResultsHeader } from "@/src/scholarship/results-header";
import { ScholarshipCard } from "@/src/scholarship/scholarship-card";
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

export default async function DiscoverPage({ searchParams }: DiscoverPageProps) {
  const filter = parseFilter(toParams(await searchParams));
  const result = await loadResults(filter);
  const today = new Date().toISOString().slice(0, 10);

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
          <section aria-label="Results">
            <ResultsUnavailable />
          </section>
        ) : (
          <>
            <div className="hidden lg:block">
              <div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto">
                <FilterRail filter={filter} facets={result.facets} />
              </div>
            </div>

            <section aria-label="Results" className="min-w-0">
              <FilterSheet filter={filter} facets={result.facets} total={result.total} />
              <ActiveFilterBar filter={filter} />
              <ResultsHeader filter={filter} total={result.total} />

              {result.total === 0 || result.rows.length === 0 ? (
                <EmptyResults filter={filter} total={result.total} />
              ) : (
                <>
                  <ul className="mt-4 space-y-3">
                    {result.rows.map((row) => (
                      <li key={row.slug} className="result-row">
                        <ScholarshipCard row={row} today={today} />
                      </li>
                    ))}
                  </ul>
                  <Pagination filter={filter} pageCount={result.pageCount} />
                </>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
