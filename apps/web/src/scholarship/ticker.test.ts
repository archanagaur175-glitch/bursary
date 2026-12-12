import { describe, expect, it } from "vitest";

import { easeValue, TICKER_DURATION_MS } from "./ticker";

describe("the count ticker", () => {
  it("starts at the old value and finishes exactly on the new one", () => {
    expect(easeValue(22, 11, 0)).toBe(22);
    expect(easeValue(22, 11, TICKER_DURATION_MS)).toBe(11);
    expect(easeValue(22, 11, TICKER_DURATION_MS + 100)).toBe(11);
  });

  it("is partway between the two values mid-flight", () => {
    const middle = easeValue(0, 100, TICKER_DURATION_MS / 2);
    expect(middle).toBeGreaterThan(0);
    expect(middle).toBeLessThan(100);
  });

  it("clamps a negative elapsed time and finishes instantly at zero duration", () => {
    expect(easeValue(5, 9, -20)).toBe(5);
    expect(easeValue(5, 9, 0, 0)).toBe(9);
  });

  it("returns the final value when there is nothing to animate", () => {
    expect(easeValue(7, 7, 0)).toBe(7);
  });
});
