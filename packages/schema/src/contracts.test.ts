import { describe, expect, it } from "vitest";

import { eligibilitySchema, unknownEligibility } from "./eligibility.js";
import { DEFAULT_FILTER, scholarshipFilterSchema } from "./filter.js";
import { confidenceBand, sourceDefinitionSchema, sourceRegistrySchema } from "./pipeline.js";
import { isVerified, seedScholarshipSchema } from "./scholarship.js";

const baseSource = {
  slug: "example-source",
  name: "Example Source",
  kind: "university" as const,
  tier: "B" as const,
  base_url: "https://example.edu/scholarships",
  user_agent: "BursaryBot/0.1 (+https://example.org/bot)",
};

const baseScholarship = {
  slug: "example-scholarship",
  title: "Example Scholarship",
  summary: "A short, neutral summary of the award.",
  provider_name: "Example University",
  provider_country: "GB",
  provider_url: "https://example.edu",
  source_url: "https://example.edu/scholarships/example",
  award_type: "tuition_only" as const,
  amount_max: 25_000,
  currency: "GBP",
  effort: "short_form" as const,
  status: "active" as const,
  next_deadline: "2027-01-15",
  eligibility: { levels: ["pg"] },
  last_verified_at: "2026-12-06",
};

describe("eligibility contract", () => {
  it("fills unknown fields with null and empty arrays", () => {
    const parsed = eligibilitySchema.parse({ levels: ["ug"] });

    expect(parsed.citizenship_in).toEqual([]);
    expect(parsed.min_gpa).toBeNull();
    expect(parsed.need_based).toBeNull();
    expect(parsed.notes).toBeNull();
  });

  it("rejects an inverted age range and an invalid GPA scale", () => {
    expect(eligibilitySchema.safeParse({ levels: ["ug"], age_min: 30, age_max: 20 }).success).toBe(
      false,
    );
    expect(eligibilitySchema.safeParse({ levels: ["ug"], min_gpa: 4, gpa_scale: 4 }).success).toBe(
      true,
    );
    expect(eligibilitySchema.safeParse({ levels: ["ug"], min_gpa: 5, gpa_scale: 4 }).success).toBe(
      false,
    );
  });

  it("builds a blank eligibility block for an unverified source", () => {
    const blank = unknownEligibility(["phd"]);
    expect(blank.levels).toEqual(["phd"]);
    expect(blank.study_countries).toEqual([]);
  });
});

describe("scholarship seed contract", () => {
  it("accepts a complete record that carries a currency with its amount", () => {
    const parsed = seedScholarshipSchema.safeParse(baseScholarship);
    expect(parsed.success).toBe(true);
  });

  it("rejects an amount without a currency", () => {
    const parsed = seedScholarshipSchema.safeParse({ ...baseScholarship, currency: null });
    expect(parsed.success).toBe(false);
  });

  it("rejects an inverted amount range", () => {
    const parsed = seedScholarshipSchema.safeParse({
      ...baseScholarship,
      amount_min: 30_000,
      amount_max: 20_000,
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects unknown keys instead of silently dropping them", () => {
    const parsed = seedScholarshipSchema.safeParse({ ...baseScholarship, amountMax: 25_000 });
    expect(parsed.success).toBe(false);
  });

  it("treats an unstated effort as unknown and accepts a stated text value", () => {
    const withoutEffort: Record<string, unknown> = { ...baseScholarship };
    delete withoutEffort.effort;
    const silent = seedScholarshipSchema.parse(withoutEffort);
    expect(silent.effort).toBeNull();
    expect(silent.value_text).toBeNull();

    const text = seedScholarshipSchema.parse({
      ...withoutEffort,
      amount_max: null,
      currency: null,
      value_text: "  full tuition fees  ",
    });
    expect(text.value_text).toBe("full tuition fees");
    expect(text.effort).toBeNull();
  });

  it("refuses a blank or overlong stated text value", () => {
    expect(seedScholarshipSchema.safeParse({ ...baseScholarship, value_text: "   " }).success).toBe(
      false,
    );
    expect(
      seedScholarshipSchema.safeParse({ ...baseScholarship, value_text: "x".repeat(301) }).success,
    ).toBe(false);
  });

  it("treats an unverified record as not verified", () => {
    const parsed = seedScholarshipSchema.parse({ ...baseScholarship, status: "unverified" });
    expect(isVerified(parsed)).toBe(false);
  });
});

describe("filter contract", () => {
  it("ships safe defaults", () => {
    expect(DEFAULT_FILTER.includeUnknown).toBe(true);
    expect(DEFAULT_FILTER.page).toBe(1);
    expect(DEFAULT_FILTER.sort).toBe("deadline");
    expect(DEFAULT_FILTER.levels).toEqual([]);
  });

  it("refuses inverted amount bounds and oversized pages", () => {
    expect(scholarshipFilterSchema.safeParse({ amountMin: 10, amountMax: 5 }).success).toBe(false);
    expect(scholarshipFilterSchema.safeParse({ pageSize: 500 }).success).toBe(false);
  });
});

describe("source registry contract", () => {
  it("keeps unapproved sources disabled", () => {
    expect(sourceDefinitionSchema.safeParse({ ...baseSource, enabled: true }).success).toBe(false);
    expect(
      sourceDefinitionSchema.safeParse({
        ...baseSource,
        enabled: true,
        approval_status: "approved",
        approved_at: "2026-12-06T00:00:00Z",
      }).success,
    ).toBe(true);
  });

  it("enforces a minimum crawl delay", () => {
    expect(sourceDefinitionSchema.safeParse({ ...baseSource, rate_limit_ms: 100 }).success).toBe(
      false,
    );
  });

  it("rejects duplicate slugs", () => {
    const result = sourceRegistrySchema.safeParse([baseSource, baseSource]);
    expect(result.success).toBe(false);
  });

  it("bands confidence for review routing", () => {
    expect(confidenceBand(0.2)).toBe("low");
    expect(confidenceBand(0.6)).toBe("medium");
    expect(confidenceBand(0.95)).toBe("high");
  });
});
