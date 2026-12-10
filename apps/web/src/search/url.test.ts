import { describe, expect, it } from "vitest";

import { DEFAULT_FILTER, scholarshipFilterSchema, type ScholarshipFilter } from "@bursary/schema";

import { parseFilter, patchFilter, serializeFilter, toParams } from "./url";

const parse = (input: Record<string, unknown> = {}): ScholarshipFilter =>
  scholarshipFilterSchema.parse(input);

const read = (query: string) => parseFilter(new URLSearchParams(query));

describe("the URL grammar", () => {
  it("writes nothing for the default filter", () => {
    expect(serializeFilter(DEFAULT_FILTER)).toBe("");
    expect(read("")).toEqual(DEFAULT_FILTER);
  });

  it("round-trips a filter through a link", () => {
    const filter = parse({
      q: "climate",
      levels: ["pg", "phd"],
      studyCountries: ["DE", "NL"],
      citizenship: "IN",
      disciplines: ["Engineering"],
      awardTypes: ["full_ride"],
      effort: ["short_form"],
      status: ["active"],
      recurrence: ["annual"],
      currency: "EUR",
      amountMin: 5000,
      amountMax: 9000,
      deadlineBefore: "2027-06-30",
      includeUnknown: false,
      sort: "amount",
      page: 2,
      pageSize: 12,
    });

    expect(read(serializeFilter(filter))).toEqual(filter);
  });

  it("sorts list values so one filter has one link", () => {
    expect(serializeFilter(parse({ levels: ["phd", "pg"] }))).toBe("level=pg&level=phd");
    expect(serializeFilter(parse({ levels: ["pg", "phd"] }))).toBe("level=pg&level=phd");
  });

  it("drops an unknown value without discarding the rest", () => {
    const filter = read("level=pg&level=diploma&country=de&country=DEU&sort=bogus&page=abc&q=daad");
    expect(filter.levels).toEqual(["pg"]);
    expect(filter.studyCountries).toEqual(["DE"]);
    expect(filter.sort).toBe(DEFAULT_FILTER.sort);
    expect(filter.page).toBe(1);
    expect(filter.q).toBe("daad");
  });

  it("treats an amount range the wrong way round as no range", () => {
    const filter = read("min=9000&max=1000");
    expect(filter.amountMin).toBeNull();
    expect(filter.amountMax).toBeNull();
  });

  it("keeps an amount range without a currency for the plan to refuse", () => {
    expect(read("min=1000").amountMin).toBe(1000);
    expect(read("min=1000").currency).toBeNull();
  });

  it("ignores an impossible date and a junk currency", () => {
    const filter = read("before=2027-02-30&cur=EURO");
    expect(filter.deadlineBefore).toBeNull();
    expect(filter.currency).toBeNull();
  });

  it("reads lower-case codes as their canonical form", () => {
    expect(read("country=de&citizen=in&cur=eur").studyCountries).toEqual(["DE"]);
    expect(read("citizen=in").citizenship).toBe("IN");
    expect(read("cur=eur").currency).toBe("EUR");
  });

  it("only turns unknowns off for the exact value zero", () => {
    expect(read("unknown=0").includeUnknown).toBe(false);
    expect(read("unknown=1").includeUnknown).toBe(true);
    expect(read("unknown=maybe").includeUnknown).toBe(true);
  });

  it("clamps paging instead of failing on a hostile link", () => {
    expect(read("page=0&size=5000").page).toBe(1);
    expect(read("page=0&size=5000").pageSize).toBe(100);
    expect(read("page=99999").page).toBe(1000);
  });

  it("normalises a page record into parameters", () => {
    const params = toParams({ q: "daad", level: ["pg", "phd"], country: undefined });
    expect(params.get("q")).toBe("daad");
    expect(params.getAll("level")).toEqual(["pg", "phd"]);
    expect(params.get("country")).toBeNull();
  });
});

describe("changing a filter", () => {
  it("returns to page one so a new filter cannot land on an empty page", () => {
    const filter = parse({ levels: ["pg"], page: 4 });
    expect(patchFilter(filter, { levels: ["phd"] }).page).toBe(1);
  });

  it("lets an explicit page through", () => {
    expect(patchFilter(DEFAULT_FILTER, { page: 3 }).page).toBe(3);
  });
});
