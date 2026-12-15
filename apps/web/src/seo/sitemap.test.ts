import { describe, expect, it } from "vitest";

import { buildSitemap } from "./sitemap";

const origin = "https://bursary.example";

describe("the sitemap", () => {
  it("always lists the catalogue index once", () => {
    const entries = buildSitemap([], origin);
    expect(entries).toEqual([
      { url: "https://bursary.example/", changeFrequency: "daily", priority: 1 },
    ]);
  });

  it("lists every live record under its slug, sorted by slug", () => {
    const entries = buildSitemap(
      [
        { slug: "zebra-award", lastVerifiedAt: null },
        { slug: "alpha-award", lastVerifiedAt: "2026-12-10" },
      ],
      origin,
    );

    expect(entries.map((entry) => entry.url)).toEqual([
      "https://bursary.example/",
      "https://bursary.example/s/alpha-award",
      "https://bursary.example/s/zebra-award",
    ]);
    expect(entries[1]?.lastModified).toEqual(new Date("2026-12-10"));
    expect(entries[2]?.lastModified).toBeUndefined();
  });

  it("dates the index with the newest verification, not the newest row", () => {
    const entries = buildSitemap(
      [
        { slug: "older", lastVerifiedAt: "2026-11-01" },
        { slug: "newer", lastVerifiedAt: "2026-12-09" },
        { slug: "unknown", lastVerifiedAt: null },
      ],
      origin,
    );
    expect(entries[0]?.lastModified).toEqual(new Date("2026-12-09"));
  });

  it("omits an unparseable verification date instead of inventing one", () => {
    const entries = buildSitemap([{ slug: "broken", lastVerifiedAt: "not-a-date" }], origin);
    expect(entries[1]?.lastModified).toBeUndefined();
    // A bad date must not become the index's date either.
    expect(entries[0]?.lastModified).toBeUndefined();
  });

  it("tolerates a trailing slash on the configured origin", () => {
    const entries = buildSitemap([{ slug: "award", lastVerifiedAt: null }], "https://bursary.example/");
    expect(entries.map((entry) => entry.url)).toEqual([
      "https://bursary.example/",
      "https://bursary.example/s/award",
    ]);
  });
});
