import { describe, expect, it } from "vitest";

import { digestDue } from "./digest-due";

describe("weekly digest cadence", () => {
  it("sends a first digest for a filter that never sent one", () => {
    expect(digestDue(null, "2027-02-01", "weekly")).toBe(true);
  });

  it("holds the digest until seven days have passed", () => {
    expect(digestDue("2027-01-26", "2027-02-01", "weekly")).toBe(false);
    expect(digestDue("2027-01-25", "2027-02-01", "weekly")).toBe(true);
  });

  it("never sends twice on the same day or from a future end", () => {
    expect(digestDue("2027-02-01", "2027-02-01", "weekly")).toBe(false);
    expect(digestDue("2027-02-02", "2027-02-01", "weekly")).toBe(false);
  });

  it("refuses an unreadable date rather than resending", () => {
    expect(digestDue("2027-02-30", "2027-03-10", "weekly")).toBe(false);
    expect(digestDue("not-a-date", "2027-03-10", "weekly")).toBe(false);
    expect(digestDue(null, "not-a-date", "weekly")).toBe(false);
  });

  it("ignores a frequency the product does not offer", () => {
    expect(digestDue(null, "2027-02-01", "daily")).toBe(false);
  });
});
