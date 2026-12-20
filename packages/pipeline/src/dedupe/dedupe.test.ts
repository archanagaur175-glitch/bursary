import { describe, expect, it } from "vitest";

import { dedupeCandidate, distinctiveTitle, type DedupeIdentity } from "./dedupe.js";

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
      identity({
        slug: "candidate",
        source_url: "https://example.org/scholarships/global/?utm_source=feed#apply",
      }),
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
    const result = dedupeCandidate(identity({ slug: "candidate", source_url: "not a url" }), [
      existing,
    ]);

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

  it("drops generic award words and provider names before scoring", () => {
    expect(distinctiveTitle("The Glenmore Postgraduate Scholarship")).toBe("glenmore");
    expect(distinctiveTitle("LLM European Law Scholarship")).toBe("european law llm");
    expect(distinctiveTitle("Chevening Scholarship")).toBe("chevening");
    // A title made only of generic words keeps them rather than scoring empty.
    expect(distinctiveTitle("The Scholarship")).toBe("scholarship the");
  });

  it("does not flag distinct Edinburgh awards that share generic words", () => {
    const pairs: Array<[string, string]> = [
      ["The Garden Scholarship", "The Glenmore Postgraduate Scholarship"],
      ["Minto Scholarship", "GREAT Scholarships 2027"],
      ["The Sibbald Scholarship", "The Glenmore Postgraduate Scholarship"],
      ["Andrew Grant Postgraduate Scholarships", "The Glenmore Postgraduate Scholarship"],
      ["Gardner Scholarship", "GREAT Scholarships 2027"],
      ["LLM European Law Scholarship", "LLM Comparative Private Law Scholarship"],
      ["Edinburgh College of Art PhD Scholarship", "Edinburgh Doctoral College Scholarships"],
      ["The Bseisu-University of Edinburgh Scholarships", "The Kenneth Denbigh Scholarship"],
    ];

    for (const [candidateTitle, existingTitle] of pairs) {
      const result = dedupeCandidate(
        identity({
          slug: "candidate",
          title: candidateTitle,
          source_url: "https://registryservices.ed.ac.uk/scholarships-and-student-funding/x",
        }),
        [
          identity({
            slug: "existing",
            title: existingTitle,
            source_url: "https://registryservices.ed.ac.uk/scholarships-and-student-funding/y",
          }),
        ],
      );

      expect(result.kind, `${candidateTitle} vs ${existingTitle}`).toBe("new");
      expect(result.reviewItem).toBeNull();
    }
  });

  it("still queues a near duplicate whose year changed", () => {
    const result = dedupeCandidate(
      identity({
        slug: "candidate",
        title: "GREAT Scholarships 2026",
        source_url: "https://registryservices.ed.ac.uk/great-2026",
      }),
      [
        identity({
          slug: "great-scholarships-2027",
          title: "GREAT Scholarships 2027",
          source_url: "https://registryservices.ed.ac.uk/great-2027",
        }),
      ],
    );

    expect(result.kind).toBe("review");
    expect(result.similarity).toBeGreaterThanOrEqual(0.55);
  });

  it("does not merge an identical title from a different provider on another URL", () => {
    const result = dedupeCandidate(
      identity({
        slug: "candidate",
        provider_name: "Another University",
        source_url: "https://other.example/global",
      }),
      [existing],
    );

    expect(result.kind).toBe("new");
    expect(result.matched).toBeNull();
    expect(result.reviewItem).toBeNull();
  });

  it("does not queue a near title from a different provider", () => {
    const result = dedupeCandidate(
      identity({
        slug: "candidate",
        title: "Example Global Scholarship 2027",
        provider_name: "Another University",
        source_url: "https://other.example/global-2027",
      }),
      [existing],
    );

    expect(result.kind).toBe("new");
    expect(result.reviewItem).toBeNull();
  });

  it("matches a fingerprint across URL spellings when the provider differs only in punctuation", () => {
    const result = dedupeCandidate(
      identity({
        slug: "candidate",
        provider_name: "example  university!",
        source_url: "https://other.example/global",
      }),
      [existing],
    );

    expect(result.kind).toBe("duplicate");
    expect(result.reason).toBe("fingerprint");
  });

  it("still merges an identity across providers when the canonical URL matches", () => {
    const result = dedupeCandidate(
      identity({
        slug: "candidate",
        provider_name: "Another University",
        source_url: "https://example.org/scholarships/global/?utm_source=feed",
      }),
      [existing],
    );

    expect(result.kind).toBe("duplicate");
    expect(result.reason).toBe("canonical_url");
  });

  it("treats the same title at a second URL as an identity duplicate", () => {
    const result = dedupeCandidate(
      identity({
        slug: "candidate",
        title: "The Bseisu-University of Edinburgh Scholarships",
        source_url: "https://registryservices.ed.ac.uk/funding-for-international-students-39",
      }),
      [
        identity({
          slug: "bseisu",
          title: "The Bseisu-University of Edinburgh Scholarships",
          source_url: "https://registryservices.ed.ac.uk/funding-for-international-students-38",
        }),
      ],
    );

    expect(result.kind).toBe("duplicate");
    expect(result.reason).toBe("fingerprint");
    expect(result.reviewItem).toBeNull();
  });
});
