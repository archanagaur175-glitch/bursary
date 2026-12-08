import { describe, expect, it } from "vitest";

import { normalizeCurrency } from "./currency.js";

describe("currency normaliser", () => {
  it("reads ISO codes next to an amount", () => {
    expect(normalizeCurrency("EUR 1,200")).toBe("EUR");
    expect(normalizeCurrency("1,712 GBP per month")).toBe("GBP");
    expect(normalizeCurrency("CHF 2'450")).toBe("CHF");
    expect(normalizeCurrency("eur")).toBe("EUR");
  });

  it("reads symbols and words", () => {
    expect(normalizeCurrency("€1,200")).toBe("EUR");
    expect(normalizeCurrency("£1,712 per month")).toBe("GBP");
    expect(normalizeCurrency("1,200 euros")).toBe("EUR");
    expect(normalizeCurrency("US$ 2,000")).toBe("USD");
    expect(normalizeCurrency("C$1,000")).toBe("CAD");
    expect(normalizeCurrency("¥1,000")).toBe("JPY");
    expect(normalizeCurrency("Swiss francs")).toBe("CHF");
  });

  it("prefers the page's word over a bare symbol", () => {
    expect(normalizeCurrency("C$1,000")).toBe("CAD");
    expect(normalizeCurrency("A$1,000")).toBe("AUD");
    expect(normalizeCurrency("S$1,000")).toBe("SGD");
  });

  it("does not treat ordinary words as currency codes", () => {
    expect(normalizeCurrency("try to apply before December")).toBeNull();
    expect(normalizeCurrency("read the PHP guide")).toBeNull();
  });

  it("returns null for ambiguity or absent money", () => {
    expect(normalizeCurrency("")).toBeNull();
    expect(normalizeCurrency(null)).toBeNull();
    expect(normalizeCurrency("kr 500")).toBeNull();
    expect(normalizeCurrency("one thousand credits")).toBeNull();
  });
});
