import { describe, expect, it } from "vitest";

import { DEFAULT_FILTER, scholarshipFilterSchema, type ScholarshipFilter } from "@bursary/schema";

import { parseTokens } from "./tokens";
import { splitTokens } from "./token-syntax";

const parse = (input: Record<string, unknown> = {}): ScholarshipFilter =>
  scholarshipFilterSchema.parse(input);

const run = (input: string, base: ScholarshipFilter = DEFAULT_FILTER) => parseTokens(base, input);

describe("splitting a palette line", () => {
  it("keeps a quoted span together", () => {
    expect(splitTokens('field:"computer science" level:pg')).toEqual({
      tokens: ['field:"computer science"', "level:pg"],
      unclosed: false,
    });
  });

  it("reports a quote that never closes", () => {
    expect(splitTokens('field:"computer science')).toEqual({
      tokens: ['field:"computer science'],
      unclosed: true,
    });
  });
});

describe("the palette token grammar", () => {
  it("turns free words into the search text", () => {
    const result = run("climate change");
    expect(result.filter.q).toBe("climate change");
    expect(result.problems).toEqual([]);
    expect(result.recognised[0]?.key).toBe("search");
  });

  it("keeps a quoted free phrase together and strips its quotes", () => {
    expect(run('"a:b" fellowship').filter.q).toBe("a:b fellowship");
    expect(run('"a:b" fellowship').problems).toEqual([]);
  });

  it("accepts codes, labels and aliases for a study level", () => {
    expect(run("level:master").filter.levels).toEqual(["pg"]);
    expect(run("level:Postgraduate").filter.levels).toEqual(["pg"]);
    expect(run("level:pg,phd").filter.levels).toEqual(["pg", "phd"]);
  });

  it("rejects a list where any value is unknown, rather than applying half", () => {
    const result = run("level:pg,bogus");
    expect(result.filter.levels).toEqual([]);
    expect(result.problems).toHaveLength(1);
  });

  it("matches status and award labels through their enum", () => {
    expect(run("status:open").filter.status).toEqual(["active"]);
    expect(run('award:"full ride"').filter.awardTypes).toEqual(["full_ride"]);
    expect(run("award:full_ride,stipend").filter.awardTypes).toEqual(["full_ride", "stipend"]);
  });

  it("reads a study country from a code, in either case", () => {
    expect(run("country:de").filter.studyCountries).toEqual(["DE"]);
    expect(run("study:NL,de").filter.studyCountries).toEqual(["NL", "DE"]);
  });

  it("takes a citizenship code, including the long key", () => {
    expect(run("citizen:in").filter.citizenship).toBe("IN");
    expect(run("nationality:KE").filter.citizenship).toBe("KE");
  });

  it("keeps a quoted field name as one value", () => {
    expect(run('field:"computer science"').filter.disciplines).toEqual(["computer science"]);
    expect(run("field:Engineering,Physics").filter.disciplines).toEqual(["Engineering", "Physics"]);
  });

  it("lets an amount follow its currency whatever the order", () => {
    expect(run("cur:EUR amount:>5000").filter).toMatchObject({
      currency: "EUR",
      amountMin: 5000,
      amountMax: null,
    });
    expect(run("amount:1000-9000 cur:eur").filter).toMatchObject({
      currency: "EUR",
      amountMin: 1000,
      amountMax: 9000,
    });
  });

  it("reads commas, operators and a base currency", () => {
    const base = parse({ currency: "USD" });
    expect(run("amount:<=8,000", base).filter.amountMax).toBe(8000);
    expect(run("amount:>5000", base).filter.amountMin).toBe(5000);
  });

  it("refuses an amount without a currency", () => {
    const result = run("amount:>5000");
    expect(result.problems[0]?.message).toContain("cur:EUR");
    expect(result.filter.amountMin).toBeNull();
  });

  it("reports a malformed, reversed or oversized amount", () => {
    expect(run("cur:EUR amount:>1000-2000").problems[0]?.message).toContain("either");
    expect(run("cur:EUR amount:9000-1000").problems[0]?.message).toContain("starts above");
    expect(run("cur:EUR amount:20000000").problems[0]?.message).toContain("maximum");
    expect(run("cur:EUR amount:lots").problems[0]?.message).toContain(">N");
  });

  it("reads a deadline and rejects an impossible date", () => {
    expect(run("deadline:<2027-06-30").filter.deadlineBefore).toBe("2027-06-30");
    expect(run("deadline:2027-06-30").filter.deadlineBefore).toBe("2027-06-30");
    expect(run("deadline:2027-02-30").filter.deadlineBefore).toBeNull();
    expect(run("deadline:2027-02-30").problems).toHaveLength(1);
  });

  it("turns unknown into the include-unknown switch", () => {
    expect(run("unknown:no").filter.includeUnknown).toBe(false);
    expect(run("unknown:yes").filter.includeUnknown).toBe(true);
    expect(run("unknown:maybe").problems[0]?.message).toContain("yes or no");
  });

  it("accepts a sort and rejects an unknown one", () => {
    expect(run("sort:newest").filter.sort).toBe("newest");
    expect(run("sort:sideways").problems[0]?.message).toContain("sort");
  });

  it("reports an unknown key, an empty value and an unclosed quote once each", () => {
    expect(run("colour:blue").problems[0]?.message).toContain("Unknown filter");
    expect(run("level:").problems[0]?.message).toContain("needs a value");
    expect(run('field:"computer science').problems).toHaveLength(1);
  });

  it("adds a value already present only once", () => {
    expect(run("level:pg", parse({ levels: ["pg"] })).filter.levels).toEqual(["pg"]);
  });

  it("overlays tokens on the current filter and keeps what it did not mention", () => {
    const base = parse({
      q: "daad",
      studyCountries: ["DE"],
      levels: ["phd"],
      page: 3,
      sort: "amount",
    });
    const filter = run("level:pg", base).filter;
    expect(filter.q).toBe("daad");
    expect(filter.studyCountries).toEqual(["DE"]);
    expect(filter.levels).toEqual(["phd", "pg"]);
    expect(filter.sort).toBe("amount");
    expect(filter.page).toBe(1);
  });

  it("replaces the search text when free words are typed", () => {
    const filter = run("climate", parse({ q: "old search" })).filter;
    expect(filter.q).toBe("climate");
  });

  it("says nothing and changes nothing for an empty line", () => {
    const result = run("");
    expect(result.recognised).toEqual([]);
    expect(result.problems).toEqual([]);
    expect(result.filter).toEqual(DEFAULT_FILTER);
  });
});
