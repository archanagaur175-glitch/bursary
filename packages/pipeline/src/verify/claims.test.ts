import { describe, expect, it } from "vitest";

import { snippetStatesCurrency, snippetStatesNumber, snippetStatesText } from "./claims.js";

describe("evidence claim checks", () => {
  it("accepts spelled-out euro amounts as EUR", () => {
    expect(snippetStatesCurrency("The monthly payment is 992 euros.", "EUR")).toBe(true);
    expect(snippetStatesCurrency("A stipend of 500 euro per month.", "EUR")).toBe(true);
    expect(snippetStatesCurrency("The monthly payment is 992 euros.", "USD")).toBe(false);
  });

  it("distinguishes prefixed dollars, bare dollars and code words", () => {
    expect(snippetStatesCurrency("The award is US$5,000.", "USD")).toBe(true);
    expect(snippetStatesCurrency("The award is US$5,000.", "SGD")).toBe(false);
    expect(snippetStatesCurrency("The award is S$5,000.", "SGD")).toBe(true);
    expect(snippetStatesCurrency("The award is S$5,000.", "USD")).toBe(false);
    expect(snippetStatesCurrency("The award is $5,000.", "USD")).toBe(true);
    expect(snippetStatesCurrency("The award is C$5,000.", "CAD")).toBe(true);
    expect(snippetStatesCurrency("The award is A$5,000.", "AUD")).toBe(true);
    expect(snippetStatesCurrency("The award is HK$5,000.", "HKD")).toBe(true);
    expect(snippetStatesCurrency("The award is NZ$5,000.", "NZD")).toBe(true);
    expect(snippetStatesCurrency("Canadian dollars 5,000.", "CAD")).toBe(true);
    expect(snippetStatesCurrency("Canadian dollars 5,000.", "USD")).toBe(false);
  });

  it("matches an amount written as a code word after the number", () => {
    expect(snippetStatesCurrency("The award is 5,000 USD.", "USD")).toBe(true);
    expect(snippetStatesCurrency("The award is 5,000 EUR.", "EUR")).toBe(true);
    expect(snippetStatesCurrency("The award is 5,000 K\u010d.", "CZK")).toBe(true);
    expect(snippetStatesCurrency("The award is 5,000 z\u0142.", "PLN")).toBe(true);
    expect(snippetStatesCurrency("The award is 5,000 USD.", "CAD")).toBe(false);
  });

  it("matches a stated figure across common thousands styles", () => {
    expect(snippetStatesNumber("The award is 1,400 euros.", 1400)).toBe(true);
    expect(snippetStatesNumber("The award is 2.100 euros.", 2100)).toBe(true);
    expect(snippetStatesNumber("The award is 1,400 euros.", 1401)).toBe(false);
  });

  it("matches scaled wording such as 1.5 million", () => {
    expect(snippetStatesNumber("The fellowship provides 1.5 million dollars.", 1_500_000)).toBe(
      true,
    );
    expect(snippetStatesNumber("The fellowship provides 1.5 million dollars.", 1_500_001)).toBe(
      false,
    );
    expect(snippetStatesNumber("The award is 50 thousand euros.", 50_000)).toBe(true);
    expect(snippetStatesNumber("The award is 2 million pounds.", 2_000_000)).toBe(true);
  });

  it("requires a stated text value to appear verbatim in its snippet", () => {
    expect(
      snippetStatesText("The scholarship covers full tuition and fees.", "Full Tuition and Fees"),
    ).toBe(true);
    expect(
      snippetStatesText("The scholarship covers\n  full tuition fees.", "full tuition fees"),
    ).toBe(true);
    expect(snippetStatesText("The scholarship covers full tuition fees.", "monthly stipend")).toBe(
      false,
    );
    expect(snippetStatesText("The scholarship covers full tuition fees.", "   ")).toBe(false);
  });
});
