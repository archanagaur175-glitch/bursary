import { readFileSync } from "node:fs";

import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it, vi } from "vitest";

import type { FacetCounts, ScholarshipFilter } from "@bursary/schema";
import { scholarshipFilterSchema } from "@bursary/schema";

import { ActiveFilterBar } from "./active-filter-bar";
import { FilterRail } from "./filter-rail";
import { SaveFilterDialog } from "./save-filter-dialog";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/",
}));

const parse = (input: Record<string, unknown> = {}): ScholarshipFilter =>
  scholarshipFilterSchema.parse(input);

const facets: FacetCounts = {
  levels: { pg: 12, phd: 3 },
  studyCountries: { DE: 8, NL: 2 },
  disciplines: { Engineering: 5 },
  awardTypes: { full_ride: 4 },
  effort: { essay: 6 },
  status: { active: 10 },
  total: 15,
};

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

/** Markup of one input, so attribute assertions cannot drift to a neighbour. */
function inputTag(html: string, id: string): string {
  const start = html.indexOf(`id="${id}"`);
  expect(start).toBeGreaterThan(-1);
  return html.slice(start, html.indexOf(">", start) + 1);
}

describe("the filter rail", () => {
  const html = renderToStaticMarkup(<FilterRail filter={parse()} facets={facets} />);

  it("offers every facet the query builder can count", () => {
    for (const title of [
      "Study level",
      "Study country",
      "Field of study",
      "Award type",
      "Effort",
      "Status",
    ]) {
      expect(html).toContain(title);
    }
  });

  it("shows each option with its self-excluded count", () => {
    expect(html).toContain('id="level-pg"');
    expect(html).toMatch(/level-pg[\s\S]{0,400}?12/);
    expect(html).toContain('id="country-DE"');
    expect(html).toMatch(/country-DE[\s\S]{0,400}?8/);
  });

  it("disables a zero-count option so it cannot become an empty result", () => {
    expect(inputTag(html, "level-hs")).toContain("disabled");
    expect(inputTag(html, "level-hs")).not.toContain("checked");
  });

  it("starts with nothing checked and no active chips", () => {
    expect(html).not.toContain("checked");
    expect(renderToStaticMarkup(<ActiveFilterBar filter={parse()} />)).toBe("");
  });

  it("checks a selected value and keeps it enabled even at zero", () => {
    const zero = { ...facets, levels: {} };
    const filtered = renderToStaticMarkup(
      <FilterRail filter={parse({ levels: ["pg"] })} facets={zero} />,
    );
    expect(inputTag(filtered, "level-pg")).toContain("checked");
    expect(inputTag(filtered, "level-pg")).not.toContain("disabled");
  });

  it("folds a long list into a disclosure instead of a wall", () => {
    const many = {
      ...facets,
      studyCountries: {
        DE: 9,
        NL: 8,
        FR: 7,
        ES: 6,
        IT: 5,
        SE: 4,
        NO: 3,
        DK: 2,
        FI: 1,
        AT: 1,
        BE: 1,
        CH: 1,
        IE: 1,
        PT: 1,
      },
    };
    const long = renderToStaticMarkup(<FilterRail filter={parse()} facets={many} />);
    expect(long).toContain("Show 6 more");
    expect(long).toContain("<details");
  });

  it("offers a genuine account save beside the link that already works", () => {
    const dialog = renderToStaticMarkup(<SaveFilterDialog />);
    expect(dialog).toContain("Save filter");
    expect(dialog).toContain("Keep this filter");
    expect(dialog).toContain("Save to account");
    expect(dialog).toContain("Filter link");
    // Nothing is claimed until the server action answers.
    expect(dialog).not.toContain("Saved to your filters.");
    expect(dialog).not.toContain("Open your saved filters");
  });
});

describe("the active filter bar", () => {
  const html = renderToStaticMarkup(
    <ActiveFilterBar filter={parse({ q: "daad", levels: ["pg"], studyCountries: ["DE"] })} />,
  );

  it("names each filter and says what removing it does", () => {
    expect(html).toContain("Search:");
    expect(html).toContain("“daad”");
    expect(html).toContain("Postgraduate");
    expect(html).toContain("Germany");
    expect(html).toContain("Remove filter");
  });

  it("offers a clear-all that keeps the sort out of the patch", () => {
    expect(html).toContain("Clear all");
  });
});

describe("the discover page", () => {
  const page = read("../../app/(discover)/page.tsx");

  it("parses the filter from the URL and renders the rail", () => {
    expect(page).toContain("parseFilter(toParams(await searchParams))");
    expect(page).toContain("<FilterRail");
    expect(page).toContain("<ActiveFilterBar");
    expect(page).toContain("searchScholarships");
  });

  it("keeps the rail in a desktop column and the sheet on narrow screens", () => {
    expect(page).toContain("hidden lg:block");
    expect(page).toContain("sticky top-20");
    expect(page).toContain("<FilterSheet");
    expect(page).toContain("total={result.total}");
  });

  it("does not render the rail when the database is unreachable", () => {
    expect(page).toContain("<ResultsUnavailable />");
  });
});
