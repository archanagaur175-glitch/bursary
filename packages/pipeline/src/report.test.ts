import { seedScholarshipSchema, type SeedScholarship } from "@bursary/schema";
import { describe, expect, it } from "vitest";

import { formatSummary, summarizeDataset } from "./report.js";

function record(overrides: Record<string, unknown> = {}): SeedScholarship {
  return seedScholarshipSchema.parse({
    slug: "example-scholarship",
    title: "Example Scholarship",
    summary: "A record used by the report tests.",
    provider_name: "Example Provider",
    provider_country: "GB",
    provider_url: "https://example.org",
    source_url: "https://example.org/scholarship",
    award_type: "full_ride",
    effort: "essay",
    status: "active",
    recurrence: "annual",
    eligibility: { levels: ["pg"] },
    evidence: {},
    ...overrides,
  });
}

describe("dataset report", () => {
  it("returns a zeroed summary for an empty dataset", () => {
    const summary = summarizeDataset([]);

    expect(summary.total).toBe(0);
    expect(summary.byLevel.pg).toBe(0);
    expect(formatSummary(summary)).toContain("0 records");
  });

  it("counts each facet the product filters on", () => {
    const summary = summarizeDataset([
      record({ amount_min: 1000, amount_max: 2000, currency: "GBP", next_deadline: "2027-01-31" }),
      record({
        slug: "second",
        award_type: "stipend",
        effort: "essay_refs",
        status: "closed",
        currency: "EUR",
        amount_max: 500,
        eligibility: { levels: ["pg", "phd"] },
      }),
      record({ slug: "third", effort: "no_essay", eligibility: { levels: ["ug"] } }),
    ]);

    expect(summary.total).toBe(3);
    expect(summary.byLevel).toMatchObject({ hs: 0, ug: 1, pg: 2, phd: 1 });
    expect(summary.byAwardType.full_ride).toBe(2);
    expect(summary.byAwardType.stipend).toBe(1);
    expect(summary.byEffort.essay).toBe(1);
    expect(summary.byEffort.essay_refs).toBe(1);
    expect(summary.byEffort.no_essay).toBe(1);
    expect(summary.byCurrency).toEqual({ GBP: 1, EUR: 1 });
    expect(summary.withAmount).toBe(2);
    expect(summary.withCurrency).toBe(2);
    expect(summary.withDeadline).toBe(1);
    expect(summary.closed).toBe(1);
  });

  it("counts a silent effort as unknown instead of inventing a level", () => {
    const summary = summarizeDataset([
      record({ effort: undefined }),
      record({ slug: "second", effort: "essay" }),
    ]);

    expect(summary.unknownEffort).toBe(1);
    expect(summary.byEffort.essay).toBe(1);
    expect(formatSummary(summary)).toMatch(/effort unknown\s+1\s+50%/);
  });

  it("renders completeness as a percentage of the dataset", () => {
    const text = formatSummary(
      summarizeDataset([
        record({ amount_max: 100, currency: "EUR", next_deadline: "2027-03-01" }),
        record({ slug: "second" }),
      ]),
    );

    expect(text).toMatch(/amount\s+1\s+50%/);
    expect(text).toMatch(/deadline\s+1\s+50%/);
  });
});
