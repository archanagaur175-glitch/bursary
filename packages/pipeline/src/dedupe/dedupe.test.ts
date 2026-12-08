import { describe, expect, it } from "vitest";

import { dedupeCandidate, type DedupeIdentity } from "./dedupe.js";

function identity(overrides: Partial<DedupeIdentity> = {}): DedupeIdentity {
  return {
    slug: "example-global-scholarship",
    title: "Example Global Scholarship",
    provider_name: "Example University",
    provider_country: "GB",
    source_url: "https://example.org/scholarships/global",
    ...overrides,
  };
}

const existing = identity();

describe("dedupe", () => {
  it("treats the same canonical URL as a duplicate", () => {
    const result = dedupeCandidate(
      identity({ slug: "candidate", source_url: "https://example.org/scholarships/global/?utm_source=feed#apply" }),
      [existing],
    );

    expect(result.kind).toBe("duplicate");
    expect(result.reason).toBe("canonical_url");
    expect(result.matched?.slug).toBe(existing.slug);
    expect(result.reviewItem).toBeNull();
  });

  it("treats an identical fingerprint on another URL as a duplicate", () => {
    const result = dedupeCandidate(
      identity({
        slug: "candidate",
        title: "example  global scholarship!",
        source_url: "https://other.example/global",
      }),
      [existing],
    );

    expect(result.kind).toBe("duplicate");
    expect(result.reason).toBe("fingerprint");
    expect(result.similarity).toBe(1);
  });

  it("queues a near duplicate for review rather than merging it", () => {
    const candidate = identity({
      slug: "candidate",
      title: "Example Global Scholarship 2027",
      source_url: "https://example.org/scholarships/global-2027",
    });

    const result = dedupeCandidate(candidate, [existing], {
      duplicateThreshold: 0.99,
      reviewThreshold: 0.5,
      sourceSlug: "example-source",
    });

    expect(result.kind).toBe("review");
    expect(result.reason).toBe("trigram");
    expect(result.similarity).toBeGreaterThanOrEqual(0.5);
    expect(result.reviewItem?.reason).toBe("duplicate");
    expect(result.reviewItem?.status).toBe("pending");
    expect(result.reviewItem?.scholarship_slug).toBe(existing.slug);
    expect(result.reviewItem?.source_slug).toBe("example-source");
    expect(result.reviewItem?.payload["similarity"]).toBe(result.similarity);
    expect(result.reviewItem?.notes).toContain(existing.slug);
  });

  it("treats a high similarity as a duplicate when the threshold says so", () => {
    const candidate = identity({
      slug: "candidate",
      title: "Example Global Scholarship 2027",
      source_url: "https://example.org/scholarships/global-2027",
    });

    const result = dedupeCandidate(candidate, [existing], {
      duplicateThreshold: 0.6,
      reviewThreshold: 0.4,
    });

    expect(result.kind).toBe("duplicate");
    expect(result.reason).toBe("trigram");
    expect(result.reviewItem).toBeNull();
  });

  it("returns new when nothing resembles the candidate", () => {
    const result = dedupeCandidate(
      identity({
        slug: "candidate",
        title: "Chevening Scholarship",
        provider_name: "UK Government",
        source_url: "https://example.org/chevening",
      }),
      [existing],
    );

    expect(result.kind).toBe("new");
    expect(result.matched).toBeNull();
    expect(result.reviewItem).toBeNull();
  });

  it("still fingerprints a candidate with an invalid URL", () => {
    const result = dedupeCandidate(
      identity({ slug: "candidate", source_url: "not a url" }),
      [existing],
    );

    expect(result.kind).toBe("duplicate");
    expect(result.reason).toBe("fingerprint");
  });

  it("keeps the first match on a tie", () => {
    const first = identity({
      slug: "first",
      source_url: "https://example.org/first",
      provider_country: "GB",
    });
    const second = identity({
      slug: "second",
      source_url: "https://example.org/second",
      provider_country: "US",
    });

    const result = dedupeCandidate(
      identity({
        slug: "candidate",
        source_url: "https://example.org/candidate",
        provider_country: "AU",
      }),
      [first, second],
    );

    expect(result.matched?.slug).toBe("first");
  });

  it("rejects nonsense thresholds", () => {
    expect(() =>
      dedupeCandidate(existing, [], { duplicateThreshold: 0.5, reviewThreshold: 0.5 }),
    ).toThrow(/thresholds/);
    expect(() =>
      dedupeCandidate(existing, [], { duplicateThreshold: 1.2, reviewThreshold: 0.5 }),
    ).toThrow(/thresholds/);
  });
});
