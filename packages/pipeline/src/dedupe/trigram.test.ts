import { describe, expect, it } from "vitest";

import { trigramSimilarity, trigrams } from "./trigram.js";

describe("trigrams", () => {
  it("pads and lower-cases the text", () => {
    const set = trigrams("Abc");
    expect(set.has("  a")).toBe(true);
    expect(set.has(" ab")).toBe(true);
    expect(set.has("abc")).toBe(true);
    expect(set.has("bc ")).toBe(true);
  });

  it("scores identical text at 1 and disjoint text at 0", () => {
    expect(trigramSimilarity("Example Scholarship", "example scholarship")).toBe(1);
    expect(trigramSimilarity("alpha", "omega")).toBe(0);
  });

  it("scores a near duplicate below an exact match", () => {
    const exact = trigramSimilarity(
      "DAAD Scholarship for Master Studies",
      "DAAD Scholarship for Master Studies",
    );
    const near = trigramSimilarity(
      "DAAD Scholarship for Master Studies",
      "DAAD Scholarship for Master's Studies 2027",
    );

    expect(near).toBeGreaterThan(0.5);
    expect(near).toBeLessThan(exact);
  });

  it("returns 0 when either side is empty", () => {
    expect(trigramSimilarity("", "something")).toBe(0);
    expect(trigramSimilarity("something", "")).toBe(0);
  });
});
