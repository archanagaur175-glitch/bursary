import { describe, expect, it } from "vitest";

import type { ScholarshipDetail } from "./detail";
import { scholarshipJsonLd, serializeJsonLd } from "./json-ld";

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
  amountMin: 1400,
  amountMax: 1400,
  currency: "EUR",
  awardsCount: null,
  effort: "essay",
  effortHoursEst: null,
  status: "active",
  recurrence: "annual",
  nextDeadline: "2027-02-17",
  confidence: 0.8,
  lastVerifiedAt: "2026-12-03",
  levels: ["pg"],
  citizenshipIn: [],
  citizenshipNotIn: [],
  residencyIn: [],
  studyCountries: ["IT", "DE"],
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

const PAGE = "https://bursary.example/s/example-award";

describe("the scholarship JSON-LD record", () => {
  it("names the grant, its funder and the page it came from", () => {
    const record = scholarshipJsonLd(detail(), PAGE);
    expect(record).toMatchObject({
      "@context": "https://schema.org",
      "@type": "MonetaryGrant",
      name: "Example Global Award",
      description: "A fully funded award for postgraduate study.",
      url: PAGE,
      sameAs: "https://example.org/scholarships/global",
      funder: {
        "@type": "Organization",
        name: "Example Foundation",
        url: "https://example.org",
      },
      dateModified: "2026-12-03",
    });
  });

  it("states an exact amount with its currency", () => {
    expect(scholarshipJsonLd(detail(), PAGE).amount).toEqual({
      "@type": "MonetaryAmount",
      value: 1400,
      currency: "EUR",
    });
  });

  it("never flattens a range or a missing amount into one number", () => {
    expect(
      scholarshipJsonLd(detail({ amountMin: 5000, amountMax: 9000 }), PAGE).amount,
    ).toBeUndefined();
    expect(
      scholarshipJsonLd(detail({ amountMin: null, amountMax: null, currency: null }), PAGE)
        .amount,
    ).toBeUndefined();
    expect(
      scholarshipJsonLd(detail({ amountMin: 1400, amountMax: 1400, currency: null }), PAGE)
        .amount,
    ).toBeUndefined();
  });

  it("lists only the countries the record actually names", () => {
    expect(scholarshipJsonLd(detail(), PAGE).eligibleRegion).toEqual([
      { "@type": "Country", name: "Italy" },
      { "@type": "Country", name: "Germany" },
    ]);
    expect(
      scholarshipJsonLd(detail({ studyCountries: [] }), PAGE).eligibleRegion,
    ).toBeUndefined();
  });

  it("omits the provider URL when the record has none", () => {
    expect(
      scholarshipJsonLd(detail({ providerUrl: "" }), PAGE).funder,
    ).toEqual({ "@type": "Organization", name: "Example Foundation" });
  });
});

describe("the inline JSON-LD payload", () => {
  it("escapes a closing script tag while staying valid JSON", () => {
    const record = scholarshipJsonLd(
      detail({ title: 'Award </script><script>alert("x")</script>' }),
      PAGE,
    );
    const payload = serializeJsonLd(record);
    expect(payload).not.toContain("</script>");
    expect(payload).not.toContain("<");
    expect(payload).not.toContain(">");
    expect(payload).not.toContain("&");
    const parsed = JSON.parse(payload) as { name: string };
    expect(parsed.name).toBe('Award </script><script>alert("x")</script>');
  });
});
