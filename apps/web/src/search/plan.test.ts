import { describe, expect, it } from "vitest";

import { scholarshipFilterSchema } from "@bursary/schema";

import { buildPlan } from "./plan";

const parse = (input: Record<string, unknown> = {}) => scholarshipFilterSchema.parse(input);

describe("the search plan", () => {
  it("has nothing to apply for an empty filter", () => {
    expect(buildPlan(parse())).toEqual([]);
  });

  it("maps each selected facet to its own clause", () => {
    const plan = buildPlan(
      parse({ levels: ["pg"], awardTypes: ["stipend"], effort: ["essay"], status: ["active"] }),
    );
    expect(plan.map((clause) => clause.kind)).toEqual(["levels", "awardTypes", "effort", "status"]);
  });

  it("drops only the excluded facet", () => {
    const plan = buildPlan(parse({ levels: ["pg"], effort: ["essay"] }), "levels");
    expect(plan.map((clause) => clause.kind)).toEqual(["effort"]);
  });

  it("carries the unknown preference into the array and range clauses", () => {
    const plan = buildPlan(
      parse({
        studyCountries: ["DE"],
        disciplines: ["Engineering"],
        deadlineBefore: "2027-06-30",
        includeUnknown: false,
      }),
    );
    expect(plan).toEqual([
      { kind: "studyCountries", values: ["DE"], includeUnknown: false },
      { kind: "disciplines", values: ["Engineering"], includeUnknown: false },
      { kind: "deadline", before: "2027-06-30", includeUnknown: false },
    ]);
  });

  it("refuses an amount range without a currency instead of guessing", () => {
    expect(buildPlan(parse({ amountMin: 5000 }))).toEqual([{ kind: "impossible" }]);
  });

  it("passes the bounds and currency through when both are present", () => {
    const plan = buildPlan(parse({ currency: "EUR", amountMin: 1000, amountMax: 9000 }));
    expect(plan).toEqual([
      { kind: "amount", currency: "EUR", min: 1000, max: 9000, includeUnknown: true },
    ]);
  });

  it("treats citizenship as its own clause", () => {
    expect(buildPlan(parse({ citizenship: "IN" }))).toEqual([{ kind: "citizenship", code: "IN" }]);
  });

  it("keeps the search text and trims it", () => {
    expect(buildPlan(parse({ q: "  daad  " }))).toEqual([{ kind: "text", value: "daad" }]);
  });
});
