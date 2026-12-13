import type { DigestItem } from "@bursary/schema";
import { describe, expect, it } from "vitest";

import { digestSubject, digestText, nextDigestPeriod } from "./digest";

const item = (overrides: Partial<DigestItem> = {}): DigestItem => ({
  slug: "example-award",
  title: "Example Award",
  providerName: "Example Foundation",
  deadline: "2027-01-15",
  ...overrides,
});

describe("digest periods", () => {
  it("covers the last seven days when nothing has been sent", () => {
    expect(nextDigestPeriod(null, "2026-12-13")).toEqual({
      start: "2026-12-06",
      end: "2026-12-13",
    });
  });

  it("chains from the previous period end across a month boundary", () => {
    expect(nextDigestPeriod("2026-11-30", "2026-12-13")).toEqual({
      start: "2026-11-30",
      end: "2026-12-13",
    });
  });

  it("chains across a year boundary", () => {
    expect(nextDigestPeriod("2026-12-31", "2027-01-07")).toEqual({
      start: "2026-12-31",
      end: "2027-01-07",
    });
  });

  it("has nothing to send when the last digest already reached today", () => {
    expect(nextDigestPeriod("2026-12-13", "2026-12-13")).toBeNull();
  });

  it("refuses a period end in the future rather than sending early", () => {
    expect(nextDigestPeriod("2026-12-20", "2026-12-13")).toBeNull();
  });

  it("returns null for an unreadable stored or current day", () => {
    expect(nextDigestPeriod("yesterday", "2026-12-13")).toBeNull();
    expect(nextDigestPeriod("2026-02-30", "2026-12-13")).toBeNull();
    expect(nextDigestPeriod(null, "2026-02-30")).toBeNull();
  });
});

describe("digest subject", () => {
  it("names the count and the filter", () => {
    expect(digestSubject("PhD in Germany", 0)).toBe('No new matches for "PhD in Germany"');
    expect(digestSubject("PhD in Germany", 1)).toBe('1 new match for "PhD in Germany"');
    expect(digestSubject("PhD in Germany", 4)).toBe('4 new matches for "PhD in Germany"');
  });
});

describe("digest body", () => {
  const base = {
    filterName: "PhD in Germany",
    filterHref: "https://bursary.example/?level=pg",
    periodStart: "2026-12-06",
    periodEnd: "2026-12-13",
    filtersHref: "https://bursary.example/filters",
  };

  it("states that nothing matched without inventing an award", () => {
    const text = digestText({ ...base, items: [], total: 0 }, "https://bursary.example");

    expect(text).toContain('Nothing new matched your saved filter "PhD in Germany"');
    expect(text).toContain("between 6 Dec 2026 and 13 Dec 2026");
    expect(text).toContain("See the filter: https://bursary.example/?level=pg");
    expect(text).not.toContain("/s/");
  });

  it("lists each award with its deadline and absolute link", () => {
    const text = digestText(
      { ...base, items: [item(), item({ slug: "second", deadline: null })], total: 2 },
      "https://bursary.example",
    );

    expect(text).toContain("2 new awards match your saved filter");
    expect(text).toContain("1. Example Award — Example Foundation");
    expect(text).toContain("Deadline: 15 Jan 2027");
    expect(text).toContain("https://bursary.example/s/example-award");
    expect(text).toContain("Deadline not stated");
  });

  it("reports the true total when the list is truncated", () => {
    const text = digestText(
      { ...base, items: [item(), item({ slug: "second" })], total: 37 },
      "https://bursary.example",
    );

    expect(text).toContain("37 new awards match");
    expect(text).toContain("The digest lists the first 2 of 37.");
  });

  it("says an unreadable filter could not be applied", () => {
    const text = digestText({ ...base, items: [], total: 0, unreadableFilter: true }, "https://x");

    expect(text).toContain("can no longer be applied");
  });
});
