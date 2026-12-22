import { describe, expect, it } from "vitest";

import { maskExcludedSentences, maskMatches } from "./mask.js";

describe("generic offset-preserving masks", () => {
  it("masks pattern matches with spaces while preserving length and other text", () => {
    const input = "Keep XYZ here and XYZ again.";
    const masked = maskMatches(input, [/XYZ/]);

    expect(masked).toHaveLength(input.length);
    expect(masked).toBe("Keep     here and     again.");
    expect(input).toBe("Keep XYZ here and XYZ again.");
  });

  it("handles stateful patterns and repeated calls without drifting offsets", () => {
    const pattern = /XYZ/g;
    const first = maskMatches("XYZ one XYZ.", [pattern]);
    const second = maskMatches("one XYZ two.", [pattern]);

    expect(first).toBe("    one    .");
    expect(second).toBe("one     two.");
    expect(pattern.lastIndex).toBe(0);
  });

  it("masks every sentence matching a pattern without moving other sentences", () => {
    const input = "Keep this. Drop that guard. Keep end.";
    const masked = maskExcludedSentences(input, [/guard/i]);

    expect(masked).toHaveLength(input.length);
    expect(masked).toContain("Keep this.");
    expect(masked).toContain("Keep end.");
    expect(masked).not.toContain("guard");
    expect(masked.slice(0, 10)).toBe("Keep this.");
  });

  it("returns the original text when there are no patterns or matches", () => {
    const input = "No change here. Still here.";
    expect(maskExcludedSentences(input, [])).toBe(input);
    expect(maskExcludedSentences(input, [/absent/i])).toBe(input);
    expect(maskMatches(input, [])).toBe(input);
    expect(maskMatches(input, [/^$/g])).toBe(input);
  });
});
