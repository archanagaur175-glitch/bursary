import { describe, expect, it } from "vitest";

import { scholarshipFilterSchema, type ScholarshipFilter } from "@bursary/schema";

import { activeFilterCount, activeFilters } from "./active";

const parse = (input: Record<string, unknown> = {}): ScholarshipFilter =>
  scholarshipFilterSchema.parse(input);

describe("the active filter bar", () => {
  it("is empty for the default filter", () => {
    expect(activeFilters(parse())).toEqual([]);
    expect(activeFilterCount(parse())).toBe(0);
  });

  it("shows one entry per selected value and names the group", () => {
    const items = activeFilters(parse({ q: "daad", levels: ["pg"], studyCountries: ["DE"] }));
    expect(items.map((item) => item.label)).toEqual(["“daad”", "Postgraduate", "Germany"]);
    expect(items.map((item) => item.facet)).toEqual(["Search", "Level", "Study in"]);
  });

  it("clears only the value it describes", () => {
    const filter = parse({ levels: ["pg", "phd"], studyCountries: ["DE", "NL"] });
    const postgraduate = activeFilters(filter).find((item) => item.id === "level:pg");
    expect(postgraduate?.clear).toEqual({ levels: ["phd"] });

    const germany = activeFilters(filter).find((item) => item.id === "country:DE");
    expect(germany?.clear).toEqual({ studyCountries: ["NL"] });
  });

  it("shows an amount range with its currency", () => {
    const [chip] = activeFilters(parse({ currency: "EUR", amountMin: 5000, amountMax: 9000 }));
    expect(chip?.label).toBe("€5,000–€9,000");
    expect(chip?.clear).toEqual({ amountMin: null, amountMax: null });
  });

  it("shows a chosen currency on its own when there is no range", () => {
    const [chip] = activeFilters(parse({ currency: "EUR" }));
    expect(chip?.facet).toBe("Currency");
    expect(chip?.clear).toEqual({ currency: null });
  });

  it("names the excluded-unknowns rule as a filter, because it changes the results", () => {
    const [chip] = activeFilters(parse({ includeUnknown: false }));
    expect(chip?.label).toBe("Excluded");
    expect(chip?.clear).toEqual({ includeUnknown: true });
  });

  it("formats the deadline without shifting the day", () => {
    const [chip] = activeFilters(parse({ deadlineBefore: "2027-06-30" }));
    expect(chip?.label).toBe("by 30 Jun 2027");
  });

  it("removes every chip by following its own clear patch", () => {
    const filter = parse({
      q: "daad",
      levels: ["pg"],
      studyCountries: ["DE"],
      citizenship: "IN",
      disciplines: ["Engineering"],
      awardTypes: ["full_ride"],
      effort: ["essay"],
      status: ["active"],
      recurrence: ["annual"],
      currency: "EUR",
      amountMin: 5000,
      deadlineBefore: "2027-06-30",
      includeUnknown: false,
    });

    let current = filter;
    let guard = 0;
    while (activeFilterCount(current) > 0 && guard < 30) {
      const [first] = activeFilters(current);
      current = { ...current, ...first?.clear };
      guard += 1;
    }

    expect(activeFilterCount(current)).toBe(0);
    expect(current.q).toBe("");
    expect(current.levels).toEqual([]);
    expect(current.includeUnknown).toBe(true);
  });
});
