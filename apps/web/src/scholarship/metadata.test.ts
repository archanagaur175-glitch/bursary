import { describe, expect, it } from "vitest";

import type { ScholarshipDetail } from "./detail";
import { scholarshipMetadata } from "./metadata";

const detail = (overrides: Partial<ScholarshipDetail> = {}): ScholarshipDetail => ({
  slug: "example-award",
  title: "Example Global Award",
  summary: "A fully funded award for postgraduate study.",
  providerName: "Example Foundation",
  providerCountry: "DE",
  providerUrl: "https://example.org",
  sourceUrl: "https://example.org/scholarships/global",
  applyUrl: null,
  awardType: "full_ride",
  amountMin: null,
  amountMax: null,
  currency: null,
  valueText: null,
  awardsCount: null,
  effort: "essay",
  effortHoursEst: null,
  status: "active",
  recurrence: "annual",
  nextDeadline: null,
  confidence: 0.8,
  lastVerifiedAt: null,
  levels: [],
  citizenshipIn: [],
  citizenshipNotIn: [],
  residencyIn: [],
  studyCountries: [],
  institutions: [],
  disciplines: [],
  minGpa: null,
  gpaScale: null,
  ageMin: null,
  ageMax: null,
  needBased: null,
  meritBased: null,
  language: [],
  notes: null,
  evidence: [],
  ...overrides,
});

describe("the scholarship metadata", () => {
  it("titles and describes the page from the record", () => {
    const metadata = scholarshipMetadata(detail());
    expect(metadata.title).toBe("Example Global Award");
    expect(metadata.description).toBe("A fully funded award for postgraduate study.");
  });

  it("makes the slug the canonical address", () => {
    expect(scholarshipMetadata(detail()).alternates).toEqual({
      canonical: "/s/example-award",
    });
  });

  it("offers the same title and summary to Open Graph and Twitter", () => {
    const metadata = scholarshipMetadata(detail());
    expect(metadata.openGraph).toMatchObject({
      type: "article",
      title: "Example Global Award",
      description: "A fully funded award for postgraduate study.",
      url: "/s/example-award",
      siteName: "Bursary",
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Example Global Award",
      description: "A fully funded award for postgraduate study.",
    });
  });
});
