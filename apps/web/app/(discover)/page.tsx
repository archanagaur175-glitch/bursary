import type { Metadata } from "next";

import type { ScholarshipFilter } from "@bursary/schema";

import { serverDatabase } from "@/src/db/server";
import { ActiveFilterBar } from "@/src/filter/active-filter-bar";
import { FilterRail } from "@/src/filter/filter-rail";
import { FilterSheet } from "@/src/filter/filter-sheet";
import { EmptyResults, ResultsUnavailable } from "@/src/scholarship/empty-results";
import { Pagination } from "@/src/scholarship/pagination";
import { ResultsHeader } from "@/src/scholarship/results-header";
import { ScholarshipCard } from "@/src/scholarship/scholarship-card";
import { searchScholarships, type SearchResult } from "@/src/search/query";
import { parseFilter, toParams } from "@/src/search/url";

const DESCRIPTION =
  "Filter verified scholarships by level, country, field, award type and effort.";

/*
 * The filtered catalogue is the same page with different query parameters, so
 * the canonical address is the unfiltered index: a shared `?level=pg` link
 * still works, but crawlers do not index every permutation as a new page.
 */
export const metadata: Metadata = {
  title: "Discover scholarships",
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    title: "Bursary — verified scholarship discovery",
    description: DESCRIPTION,
    url: "/",
    siteName: "Bursary",
  },
  twitter: {
    card: "summary",
    title: "Bursary — verified scholarship discovery",
    description: DESCRIPTION,
  },
};

interface DiscoverPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function loadResults(filter: ScholarshipFilter): Promise<SearchResult | null> {
  try {
    return await searchScholarships(serverDatabase(), filter);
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
