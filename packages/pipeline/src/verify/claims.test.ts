import { describe, expect, it } from "vitest";

import { snippetStatesCurrency, snippetStatesNumber, snippetStatesText } from "./claims.js";

describe("evidence claim checks", () => {
  it("accepts spelled-out euro amounts as EUR", () => {
    expect(snippetStatesCurrency("The monthly payment is 992 euros.", "EUR")).toBe(true);
    expect(snippetStatesCurrency("A stipend of 500 euro per month.", "EUR")).toBe(true);
    expect(snippetStatesCurrency("The monthly payment is 992 euros.", "USD")).toBe(false);
  });

  it("matches a stated figure across common thousands styles", () => {
    expect(snippetStatesNumber("The award is 1,400 euros.", 1400)).toBe(true);
    expect(snippetStatesNumber("The award is 2.100 euros.", 2100)).toBe(true);
    expect(snippetStatesNumber("The award is 1,400 euros.", 1401)).toBe(false);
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
