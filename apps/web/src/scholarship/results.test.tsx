import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it, vi } from "vitest";

import { scholarshipFilterSchema, type ScholarshipFilter } from "@bursary/schema";

import { EmptyResults, ResultsUnavailable } from "./empty-results";
import { Pagination } from "./pagination";
import { ResultsHeader } from "./results-header";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/",
}));

const parse = (input: Record<string, unknown> = {}): ScholarshipFilter =>
  scholarshipFilterSchema.parse(input);

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

describe("the results header", () => {
  it("states the count and offers sort and page size", () => {
    const html = renderToStaticMarkup(<ResultsHeader filter={parse()} total={22} />);
    expect(html).toContain("22");
    expect(html).toContain("scholarships");
    expect(html).toContain('for="result-sort"');
    expect(html).toContain('id="result-sort"');
    expect(html).toContain('for="result-size"');
    expect(html).toContain("Deadline");
    expect(html).toContain("Amount");
    expect(html).toContain("Effort");
  });

  it("marks the current sort and page size as selected", () => {
    const html = renderToStaticMarkup(
      <ResultsHeader filter={parse({ sort: "amount", pageSize: 12 })} total={7} />,
    );
    expect(html).toContain('<option value="amount" selected="">');
    expect(html).toContain('<option value="12" selected="">');
    expect(html).toContain('<option value="24">');
  });

  it("keeps a hand-edited page size available instead of dropping it", () => {
    const html = renderToStaticMarkup(<ResultsHeader filter={parse({ pageSize: 30 })} total={4} />);
    expect(html).toContain('<option value="30" selected="">');
    expect(html).toContain('<option value="12">');
    expect(html).toContain('<option value="48">');
  });
});

describe("pagination", () => {
  it("links to the neighbouring pages while keeping the filter", () => {
    const html = renderToStaticMarkup(
      <Pagination filter={parse({ levels: ["pg"], page: 2 })} pageCount={3} />,
    );
    expect(html).toContain('aria-label="Pagination"');
    expect(html).toContain('href="/?level=pg"');
    expect(html).toContain('href="/?level=pg&amp;page=3"');
    expect(html).toContain('rel="prev"');
    expect(html).toContain('rel="next"');
    expect(html).toContain("Page 2 of 3");
  });

  it("disables the previous link on the first page", () => {
    const html = renderToStaticMarkup(<Pagination filter={parse()} pageCount={3} />);
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('href="/?page=2"');
    expect(html).not.toContain('rel="prev"');
  });

  it("renders nothing for a single page", () => {
    expect(renderToStaticMarkup(<Pagination filter={parse()} pageCount={1} />)).toBe("");
    expect(renderToStaticMarkup(<Pagination filter={parse()} pageCount={0} />)).toBe("");
  });

  it("clamps a page number past the end to the real last page", () => {
    const html = renderToStaticMarkup(<Pagination filter={parse({ page: 99 })} pageCount={2} />);
    expect(html).toContain("Page 2 of 2");
    expect(html).toContain('href="/"');
    expect(html).not.toContain('rel="next"');
  });
});

describe("empty results", () => {
  it("names the search that found nothing and offers both ways out", () => {
    const html = renderToStaticMarkup(
      <EmptyResults filter={parse({ q: "daad", levels: ["pg"], sort: "amount" })} total={0} />,
    );
    expect(html).toContain("No awards match “daad”");
    expect(html).toContain("Clear search");
    expect(html).toContain('href="/?level=pg&amp;sort=amount"');
    expect(html).toContain("Clear all filters");
    expect(html).toContain('href="/?sort=amount"');
  });

  it("explains that a filter excluded everything and clears it", () => {
    const html = renderToStaticMarkup(
      <EmptyResults
        filter={parse({ levels: ["pg"], studyCountries: ["DE"], sort: "amount" })}
        total={0}
      />,
    );
    expect(html).toContain("No awards match these filters");
    expect(html).toContain("unknown detail is never treated as a match");
    expect(html).toContain('href="/?sort=amount"');
  });

  it("does not blame a filter for an empty catalogue", () => {
    const html = renderToStaticMarkup(<EmptyResults filter={parse()} total={0} />);
    expect(html).toContain("The catalogue is empty");
    expect(html).not.toContain("Clear all filters");
    expect(html).toContain("verified");
  });

  it("tells a page past the end apart from an empty result set", () => {
    const html = renderToStaticMarkup(
      <EmptyResults filter={parse({ levels: ["pg"], page: 9 })} total={22} />,
    );
    expect(html).toContain("That page is past the end");
    expect(html).toContain("22 awards");
    expect(html).toContain('href="/?level=pg"');
    expect(html).toContain("Go to page 1");
  });

  it("states an outage without pretending the catalogue is empty", () => {
    const html = renderToStaticMarkup(<ResultsUnavailable />);
    expect(html).toContain("Search is unavailable");
    expect(html).toContain("Nothing was guessed");
    expect(html).not.toContain("catalogue is empty");
  });
});

describe("the discover page and virtualization", () => {
  const page = read("../../app/(discover)/page.tsx");
  const css = read("../../app/globals.css");

  it("wires the header, empty states and pagination", () => {
    expect(page).toContain("<ResultsHeader filter={filter} total={result.total} />");
    expect(page).toContain("<EmptyResults filter={filter} total={result.total} />");
    expect(page).toContain("<Pagination filter={filter} pageCount={result.pageCount} />");
    expect(page).toContain("<ResultsUnavailable />");
  });

  it("skips layout and paint for rows outside the viewport", () => {
    expect(page).toContain('className="result-row"');
    expect(css).toContain(".result-row");
    expect(css).toContain("content-visibility: auto");
    expect(css).toContain("contain-intrinsic-size: auto 20rem");
  });
});
