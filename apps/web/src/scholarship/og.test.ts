import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import type { ScholarshipDetail } from "./detail";
import { OG_CACHE_CONTROL, ogCopy, OG_SIZE, truncateTitle } from "./og";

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
  amountMin: 5000,
  amountMax: 9000,
  currency: "EUR",
  valueText: null,
  awardsCount: null,
  effort: "essay",
  effortHoursEst: null,
  status: "active",
  recurrence: "annual",
  nextDeadline: "2026-12-17",
  confidence: 0.8,
  lastVerifiedAt: null,
  levels: ["pg"],
  citizenshipIn: [],
  citizenshipNotIn: [],
  residencyIn: [],
  studyCountries: ["DE"],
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

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

describe("the social card copy", () => {
  it("states the provider, the amount and the deadline", () => {
    expect(ogCopy(detail(), "2026-12-10")).toEqual({
      title: "Example Global Award",
      provider: "Example Foundation · Germany",
      award: "€5,000–€9,000",
      deadline: "Closes in 7 days",
    });
  });

  it("states an exact amount once instead of as a one-value range", () => {
    expect(ogCopy(detail({ amountMin: 1400, amountMax: 1400 }), "2026-12-10").award).toBe("€1,400");
    expect(ogCopy(detail({ amountMin: 1400, amountMax: null }), "2026-12-10").award).toBe(
      "€1,400+",
    );
    expect(ogCopy(detail({ amountMin: null, amountMax: 1400 }), "2026-12-10").award).toBe(
      "up to €1,400",
    );
  });

  it("says an unknown amount and deadline plainly", () => {
    const copy = ogCopy(
      detail({ amountMin: null, amountMax: null, currency: null, nextDeadline: null }),
      "2026-12-10",
    );
    expect(copy.award).toBe("Amount not stated");
    expect(copy.deadline).toBe("Deadline not stated");
  });

  it("states a non-numeric value when no figure is given", () => {
    const copy = ogCopy(
      detail({
        amountMin: null,
        amountMax: null,
        currency: null,
        valueText: "Full tuition and fees",
      }),
      "2026-12-10",
    );
    expect(copy.award).toBe("Full tuition and fees");
  });

  it("truncates a long title on a word boundary", () => {
    const long = "A very long scholarship title ".repeat(10).trim();
    const short = truncateTitle(long);
    expect(short.length).toBeLessThanOrEqual(109);
    expect(short.endsWith("…")).toBe(true);
    expect(short).not.toContain("  ");
    expect(truncateTitle("Short title")).toBe("Short title");
  });

  it("renders a 1200 by 630 image", () => {
    expect(OG_SIZE).toEqual({ width: 1200, height: 630 });
  });

  it("lets a CDN hold the card while a browser revalidates", () => {
    expect(OG_CACHE_CONTROL).toContain("s-maxage=86400");
    expect(OG_CACHE_CONTROL).toContain("stale-while-revalidate=604800");
    expect(OG_CACHE_CONTROL).toContain("max-age=0");
  });
});

describe("the social image route", () => {
  const route = read("../../app/s/[slug]/opengraph-image.tsx");

  it("uses the shared loader and a branded fallback", () => {
    expect(route).toContain("loadScholarshipDetail");
    expect(route).toContain("ImageResponse");
    expect(route).toContain("FALLBACK");
    expect(route).toContain("ogCopy");
  });

  it("answers notFound for a missing record and sets the card's cache header", () => {
    expect(route).toContain("if (detail === null) notFound()");
    expect(route).toContain('headers: { "Cache-Control": OG_CACHE_CONTROL }');
  });

  it("flattens the self-hosted faces and caches them for the process", () => {
    expect(route).toContain("flattenVariableFont");
    expect(route).toContain("Inter.var.ttf");
    expect(route).toContain("Fraunces.var.ttf");
    expect(route).toContain("fonts ??=");
    expect(route).toContain("fonts: faces");
  });

  it("still renders a card when the fonts cannot be read", () => {
    expect(route).toContain("faces = await cardFonts()");
    expect(route).toContain("faces = undefined");
    expect(route).toContain("open graph fonts failed:");
  });

  it("declares its size, type and Node runtime", () => {
    expect(route).toContain("export const size = OG_SIZE");
    expect(route).toContain('export const contentType = "image/png"');
    expect(route).toContain('export const runtime = "nodejs"');
    expect(route).toContain("export const alt");
  });
});

describe("the scholarship page wiring", () => {
  const page = read("../../app/s/[slug]/page.tsx");
  const layout = read("../../app/layout.tsx");

  it("generates metadata from the record and caches the read", () => {
    expect(page).toContain("generateMetadata");
    expect(page).toContain("scholarshipMetadata(detail)");
    expect(page).toContain("cache((slug: string)");
  });

  it("embeds the serialised JSON-LD once on the full page", () => {
    expect(page).toContain('type="application/ld+json"');
    expect(page).toContain("serializeJsonLd");
    expect(page).toContain("scholarshipJsonLd");
    expect(page).toContain("siteUrl()");
  });

  it("sets a metadata base and a title template", () => {
    expect(layout).toContain("metadataBase: new URL(siteUrl())");
    expect(layout).toContain('template: "%s | Bursary"');
  });
});
