import { scholarshipExtractionSchema, type ScholarshipExtraction } from "@bursary/schema";
import { describe, expect, it } from "vitest";

import { MockExtractor } from "./mock.js";

const url = "https://example.org/scholarships/global";

const item: ScholarshipExtraction = scholarshipExtractionSchema.parse({
  title: "Example Global Scholarship",
  summary: "A scholarship for postgraduate study.",
  provider_name: "Example University",
  provider_country: "GB",
  provider_url: "https://example.org",
  source_url: url,
  award_type: "stipend",
  effort: "short_form",
  status: "active",
  eligibility: { levels: ["pg"] },
});

const input = {
  url,
  body: "<html>cached page</html>",
  pageText: "cached page",
  fetchedAt: "2026-12-07",
};

describe("MockExtractor", () => {
  it("replays the candidates registered for a URL", async () => {
    const extractor = new MockExtractor([{ url, items: [item] }]);

    const items = await extractor.extract(input);

    expect(extractor.name).toBe("mock");
    expect(items).toHaveLength(1);
    expect(items[0]?.title).toBe("Example Global Scholarship");
  });

  it("returns no candidates for an unregistered URL", async () => {
    const extractor = new MockExtractor([]);

    await expect(extractor.extract(input)).resolves.toEqual([]);
  });

  it("returns copies so a caller cannot mutate the mock", async () => {
    const extractor = new MockExtractor([{ url, items: [item] }]);

    const first = await extractor.extract(input);
    first[0]!.title = "Changed";

    const second = await extractor.extract(input);
    expect(second[0]?.title).toBe("Example Global Scholarship");
  });
});
