import { scholarshipExtractionSchema, type SeedScholarship } from "@bursary/schema";
import { describe, expect, it } from "vitest";

import { formatRolloverReport, rolloverDataset } from "./job.js";

function record(overrides: Record<string, unknown> & { slug: string }): SeedScholarship {
  const { slug, ...rest } = overrides;
  return {
    slug,
    ...scholarshipExtractionSchema.parse({
      title: `Scholarship ${slug}`,
      summary: "A scholarship for postgraduate study.",
      provider_name: "Example University",
      provider_country: "GB",
      provider_url: "https://example.org",
      source_url: `https://example.org/scholarships/${slug}`,
      award_type: "stipend",
      effort: "short_form",
      status: "active",
      recurrence: "annual",
      next_deadline: "2026-01-15",
      eligibility: { levels: ["pg"] },
      ...rest,
    }),
  } as SeedScholarship;
}

describe("rollover job", () => {
  const records: SeedScholarship[] = [
    record({ slug: "passed-annual", next_deadline: "2026-01-15" }),
    record({ slug: "still-open", next_deadline: "2027-06-30" }),
    record({ slug: "rolling", status: "rolling", next_deadline: null, recurrence: "rolling" }),
    record({ slug: "unverified", status: "unverified" }),
  ];

  const result = rolloverDataset(records, { today: "2026-12-08" });

  it("counts each outcome", () => {
    expect(result.summary).toEqual({
      total: 4,
      unchanged: 2,
      activated: 0,
      closed: 0,
      projected: 1,
      unverified: 1,
      cycles: 2,
    });
  });

  it("updates only the rolled record and keeps its stated deadline", () => {
    const rolled = result.records.find((entry) => entry.slug === "passed-annual");
    const open = result.records.find((entry) => entry.slug === "still-open");

    expect(rolled?.status).toBe("expected");
    expect(rolled?.next_deadline).toBe("2026-01-15");
    expect(open?.status).toBe("active");
    expect(open?.next_deadline).toBe("2027-06-30");
  });

  it("records the closed and projected cycles against the slug", () => {
    expect(result.cycles).toHaveLength(2);
    expect(result.cycles.map((cycle) => cycle.scholarship_slug)).toEqual([
      "passed-annual",
      "passed-annual",
    ]);
    expect(result.cycles[1]?.projected).toBe(true);
    expect(result.cycles[1]?.deadline_at).toBe("2027-01-15");
  });

  it("reports only the changed records", () => {
    expect(result.changes).toHaveLength(1);
    expect(result.changes[0]).toMatchObject({
      slug: "passed-annual",
      from: "active",
      to: "expected",
      projected_deadline: "2027-01-15",
    });
  });

  it("is idempotent when run again on its own output", () => {
    const again = rolloverDataset(result.records, { today: "2026-12-08" });

    expect(again.summary.projected).toBe(0);
    expect(again.changes).toEqual([]);
    expect(again.cycles.map((cycle) => cycle.cycle_label)).toEqual([
      "annual 2026",
      "annual 2027",
    ]);
  });

  it("formats a readable report", () => {
    const text = formatRolloverReport(result, "2026-12-08");

    expect(text).toContain("Rollover as of 2026-12-08: 4 records");
    expect(text).toContain("projected     1");
    expect(text).toContain("Cycles to record: 2");
    expect(text).toContain("passed-annual  active → expected → 2027-01-15");
  });
});
