import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it, vi } from "vitest";

import type { FacetCounts, ScholarshipFilter } from "@bursary/schema";
import { scholarshipFilterSchema } from "@bursary/schema";

import { FilterSheet } from "./filter-sheet";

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

const render = (filter: ScholarshipFilter = parse(), total = 22) =>
  renderToStaticMarkup(<FilterSheet filter={filter} facets={facets} total={total} />);

describe("the filter sheet", () => {
  it("starts closed behind a mobile-only trigger", () => {
    const html = render();
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="filter-sheet"');
    expect(html).toContain("lg:hidden");
    expect(html).toContain("Filters");
    expect(html).toContain('id="filter-sheet"');
    expect(html).toContain('aria-labelledby="filter-sheet-title"');
    expect(html).not.toMatch(/<dialog[^>]*\sopen/);
  });

  it("is a bottom sheet with its own named close action", () => {
    const html = render();
    expect(html).toContain("mt-auto");
    expect(html).toContain("h-[85dvh]");
    expect(html).toContain("rounded-t-xl");
    expect(html).toContain('id="filter-sheet-title"');
    expect(html).toContain('aria-label="Close filters"');
  });

  it("carries the same rail with prefixed ids so nothing collides", () => {
    const html = render();
    expect(html).toContain("Study level");
    expect(html).toContain('id="sheet-level-pg"');
    expect(html).toContain('id="sheet-country-DE"');
    expect(html).toContain('id="sheet-save-filter-title"');
  });

  it("counts the active filters on the trigger", () => {
    const html = render(parse({ levels: ["pg"], studyCountries: ["DE"] }));
    expect(html).toContain('aria-label="Filters, 2 active"');
    expect(html).toMatch(/bg-accent[^>]*>\s*2\s*</);
  });

  it("ends with the real result count and a working close", () => {
    expect(render(parse(), 22)).toContain("Show 22 scholarships");
    expect(render(parse(), 1)).toContain("Show 1 scholarship");
    expect(render()).toContain("Close");
  });
});
