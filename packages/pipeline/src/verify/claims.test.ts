import { describe, expect, it } from "vitest";

import { snippetStatesCurrency, snippetStatesNumber } from "./claims.js";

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
});
