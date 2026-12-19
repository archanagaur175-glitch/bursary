import { describe, expect, it } from "vitest";

import {
  AWARD_METER_CEILING,
  AWARD_METER_MIN_SPAN,
  awardFraction,
  awardSpan,
  effortPips,
} from "./meters";

describe("the award meter", () => {
  it("is logarithmic and monotonic", () => {
    expect(awardFraction(0)).toBe(0);
    expect(awardFraction(100)).toBeGreaterThan(0);
    expect(awardFraction(10_000)).toBeGreaterThan(awardFraction(1_000));
    expect(awardFraction(AWARD_METER_CEILING)).toBe(1);
  });

  it("fills the track for an award above the ceiling and ignores nonsense", () => {
    expect(awardFraction(5_000_000)).toBe(1);
    expect(awardFraction(-10)).toBe(0);
    expect(awardFraction(Number.NaN)).toBe(0);
    expect(awardFraction(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it("has no bar when both ends are unknown", () => {
    expect(awardSpan(null, null, "EUR")).toBeNull();
  });

  it("marks the interval between a known minimum and maximum", () => {
    const span = awardSpan(1_000, 9_000, null);
    expect(span).not.toBeNull();
    expect(span?.start).toBeCloseTo(awardFraction(1_000));
    expect(span?.width).toBeCloseTo(awardFraction(9_000) - awardFraction(1_000));
    expect(span?.label).toContain("1,000");
    expect(span?.label).toContain("9,000");
  });

  it("uses the whole track for an open maximum and a marker for an open minimum", () => {
    const upTo = awardSpan(null, 50_000, null);
    expect(upTo?.start).toBe(0);
    expect(upTo?.width).toBeCloseTo(awardFraction(50_000));
    expect(upTo?.label).toContain("up to");

    const from = awardSpan(50_000, null, null);
    expect(from?.start).toBeCloseTo(awardFraction(50_000));
    expect(from?.width).toBe(AWARD_METER_MIN_SPAN);
    expect(from?.label).toContain("+");
  });
});

describe("the effort meter", () => {
  it("fills one pip per position on the effort scale", () => {
    expect(effortPips("no_essay").filled).toBe(1);
    expect(effortPips("short_form").filled).toBe(2);
    expect(effortPips("essay").filled).toBe(3);
    expect(effortPips("essay_refs").filled).toBe(4);
    expect(effortPips("full_portfolio").filled).toBe(5);
  });

  it("names the level and always renders five pips", () => {
    expect(effortPips("essay_refs")).toMatchObject({
      total: 5,
      label: "Essay + references",
    });
  });

  it("fills none for a level it does not know", () => {
    expect(effortPips("vibes")).toMatchObject({ filled: 0, total: 5, label: "Unknown" });
    expect(effortPips(null)).toMatchObject({ filled: 0, total: 5, label: "Unknown" });
  });

  it("has no bar when an award states only currency or a text value", () => {
    expect(awardSpan(null, null, "EUR")).toBeNull();
    expect(awardSpan(null, null, null)).toBeNull();
  });
});
