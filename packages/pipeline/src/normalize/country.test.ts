import { describe, expect, it } from "vitest";

import { buildCountryIndex, normalizeCountry } from "./country.js";

const index = buildCountryIndex([
  { code: "GB", alpha3: "GBR", name: "United Kingdom of Great Britain and Northern Ireland" },
  { code: "US", alpha3: "USA", name: "United States of America" },
  { code: "KR", alpha3: "KOR", name: "Korea, Republic of" },
  { code: "DE", alpha3: "DEU", name: "Germany" },
  { code: "CD", alpha3: "COD", name: "Congo, Democratic Republic of the" },
  { code: "CG", alpha3: "COG", name: "Congo" },
  { code: "CI", alpha3: "CIV", name: "Côte d'Ivoire" },
]);

describe("country normaliser", () => {
  it("accepts alpha-2 and alpha-3 codes", () => {
    expect(normalizeCountry("GB", index)).toBe("GB");
    expect(normalizeCountry("gbr", index)).toBe("GB");
    expect(normalizeCountry("DE", index)).toBe("DE");
  });

  it("matches the full ISO name", () => {
    expect(normalizeCountry("United Kingdom of Great Britain and Northern Ireland", index)).toBe(
      "GB",
    );
    expect(normalizeCountry("United States of America", index)).toBe("US");
  });

  it("matches an order-insensitive name", () => {
    expect(normalizeCountry("Republic of Korea", index)).toBe("KR");
    expect(normalizeCountry("Korea, Republic of", index)).toBe("KR");
  });

  it("resolves common short forms through the reference list", () => {
    expect(normalizeCountry("UK", index)).toBe("GB");
    expect(normalizeCountry("Great Britain", index)).toBe("GB");
    expect(normalizeCountry("USA", index)).toBe("US");
    expect(normalizeCountry("South Korea", index)).toBe("KR");
  });

  it("strips diacritics and punctuation", () => {
    expect(normalizeCountry("cote d'ivoire", index)).toBe("CI");
    expect(normalizeCountry("Côte d’Ivoire", index)).toBe("CI");
  });

  it("returns null for unknown or empty input", () => {
    expect(normalizeCountry("Deutschland", index)).toBeNull();
    expect(normalizeCountry("", index)).toBeNull();
    expect(normalizeCountry(null, index)).toBeNull();
  });

  it("rejects a non-ISO code in the reference list", () => {
    expect(() => buildCountryIndex([{ code: "GBR", name: "Britain" }])).toThrow(/alpha-2/);
  });
});
