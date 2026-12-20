import { readFileSync } from "node:fs";

import { queuedCandidateSchema } from "@bursary/schema";
import { beforeAll, describe, expect, it } from "vitest";

import { MockExtractor, type MockPage } from "../extract/mock.js";
import { runEndToEnd, type EndToEndResult, type PipelineDocument } from "./run.js";

function read(name: string): string {
  return readFileSync(new URL(`../../fixtures/e2e/${name}`, import.meta.url), "utf8");
}

const pages = JSON.parse(read("candidates.json")) as MockPage[];

const documents: PipelineDocument[] = [
  {
    url: "https://example.org/scholarships/global",
    body: read("global.html"),
    fetchedAt: "2027-06-30",
  },
  {
    url: "https://example.org/scholarships/global-review",
    body: read("global-review.html"),
    fetchedAt: "2027-06-30",
  },
  {
    url: "https://example.org/scholarships/partial",
    body: read("partial.html"),
    fetchedAt: "2027-06-30",
  },
];

const input = {
  extractor: new MockExtractor(pages),
  documents,
  sourceSlug: "example-source",
  checkedAt: "2027-06-30T12:00:00Z",
  today: "2027-06-30",
};

describe("offline end-to-end", () => {
  let result: EndToEndResult;

  beforeAll(async () => {
    result = await runEndToEnd(input);
  });

  it("accepts a fully proven candidate and rolls it over", () => {
    const row = result.documents[0]?.results[0];

    expect(row?.outcome).toBe("accepted");
    expect(row?.status).toBe("expected");
    expect(row?.removed).toEqual([]);
    expect(row?.confidence).toBeGreaterThanOrEqual(0.8);
    expect(row?.cycles.map((cycle) => cycle.deadline_at)).toEqual(["2027-01-15", "2028-01-15"]);
  });

  it("sends a near-duplicate to the review queue instead of accepting it", () => {
    const row = result.documents[1]?.results[0];

    expect(row?.outcome).toBe("review");
    expect(row?.matched_slug).toBe("example-global-scholarship");
    expect(row?.status).toBeNull();
    expect(row?.similarity).toBeGreaterThanOrEqual(0.55);
    expect(result.reviewItems).toHaveLength(1);
    expect(result.reviewItems[0]?.reason).toBe("duplicate");
    expect(result.reviewItems[0]?.scholarship_slug).toBe("example-global-scholarship");
    const candidate = queuedCandidateSchema.parse(result.reviewItems[0]?.payload["candidate"]);
    expect(candidate.record.title).toBe("Example Global Scholarship 2028");
    expect(candidate.record.source_url).toBe("https://example.org/scholarships/global-review");
    expect(candidate.source_slug).toBe("example-source");
    expect(candidate.checked_at).toBe("2027-06-30T12:00:00Z");
    expect(candidate.fetched_at).toBe("2027-06-30");
    expect(candidate.content_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(candidate.confidence).toBe(row?.confidence);
  });

  it("accepts a partly proven candidate with the unproven amount nulled", () => {
    const row = result.documents[2]?.results[0];

    expect(row?.outcome).toBe("accepted");
    expect(row?.status).toBe("closed");
    expect(row?.removed).toEqual(["amount_min", "amount_max", "currency"]);
    expect(row?.record?.amount_min).toBeNull();
    expect(row?.record?.value_text).toBe("full tuition fees");
    expect(row?.cycles).toHaveLength(1);
  });

  it("summarises the run", () => {
    expect(result.summary).toEqual({
      documents: 3,
      candidates: 3,
      accepted: 2,
      duplicates: 0,
      reviews: 1,
      rejected: 0,
      cycles: 3,
    });
  });

  it("skips a page it already accepted", async () => {
    const twice = await runEndToEnd({
      ...input,
      documents: [documents[0]!, documents[0]!],
    });
    const second = twice.documents[1]?.results[0];

    expect(second?.outcome).toBe("duplicate");
    expect(second?.matched_slug).toBe("example-global-scholarship");
    expect(second?.similarity).toBe(1);
    expect(second?.reason).toBe("canonical_url");
    expect(twice.summary.duplicates).toBe(1);
  });

  it("dedupes against the existing catalogue", async () => {
    const existing = await runEndToEnd({
      ...input,
      documents: [documents[0]!],
      existing: [
        {
          slug: "example-global-scholarship",
          title: "Example Global Scholarship",
          provider_name: "Example University",
          provider_country: "GB",
          source_url: "https://example.org/scholarships/global",
        },
      ],
    });

    expect(existing.summary.duplicates).toBe(1);
    expect(existing.summary.accepted).toBe(0);
  });
});
