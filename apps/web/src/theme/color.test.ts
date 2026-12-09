import { describe, expect, it } from "vitest";

import { contrastRatio, parseHex, relativeLuminance } from "./color";

describe("hex parsing", () => {
  it("expands the three digit form", () => {
    expect(parseHex("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHex("#0a0")).toEqual({ r: 0, g: 170, b: 0 });
  });

  it("reads six digit values and tolerates surrounding space", () => {
    expect(parseHex(" #1b1712 ")).toEqual({ r: 27, g: 23, b: 18 });
  });

  it("rejects anything that is not a hex colour", () => {
    expect(() => parseHex("rgb(0 0 0)")).toThrow(/hex colour/);
    expect(() => parseHex("#12345")).toThrow(/hex colour/);
    expect(() => parseHex("var(--ink)")).toThrow(/hex colour/);
  });
});

describe("relative luminance", () => {
  it("anchors black and white", () => {
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBe(0);
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 6);
  });
});

describe("contrast ratio", () => {
  it("is 21:1 for black on white and 1:1 for a colour on itself", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#0b5f52", "#0b5f52")).toBeCloseTo(1, 5);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#faf6ee", "#1b1712")).toBeCloseTo(
      contrastRatio("#1b1712", "#faf6ee"),
      10,
    );
  });

  it("matches the reference value for #767676 on white", () => {
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 1);
  });
});
