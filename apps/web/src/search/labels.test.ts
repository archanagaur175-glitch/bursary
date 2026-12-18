import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { COUNTRY_NAMES } from "./country-names";
import { countryName, facetValueLabel, formatAmountRange, formatDate, languageName } from "./labels";

interface SeedCountry {
  readonly code: string;
  readonly name: string;
}

const seed = JSON.parse(
  readFileSync(new URL("../../../../packages/db/seeds/countries.json", import.meta.url), "utf8"),
) as SeedCountry[];

describe("country names", () => {
  it("matches the committed ISO seed exactly", () => {
    const fromSeed = Object.fromEntries(seed.map((row) => [row.code, row.name]));
    expect({ ...COUNTRY_NAMES }).toEqual(fromSeed);
  });

  it("names a code and falls back to the code itself", () => {
    expect(countryName("DE")).toBe("Germany");
    expect(countryName("de")).toBe("Germany");
    expect(countryName("ZZ")).toBe("ZZ");
  });

  it("labels a study-country facet through the same map", () => {
    expect(facetValueLabel("studyCountries", "HK")).toBe("Hong Kong");
  });
});

describe("language names", () => {
  it("names a language from its code or plain name and keeps an unknown value", () => {
    expect(languageName("en")).toBe("English");
    expect(languageName("DE")).toBe("German");
    expect(languageName("english")).toBe("English");
    expect(languageName("Klingon")).toBe("Klingon");
  });
});

describe("dates and amounts", () => {
  it("formats a stored date in UTC regardless of the host zone", () => {
    expect(formatDate("2027-01-15")).toBe("15 Jan 2027");
    expect(formatDate("not-a-date")).toBe("not-a-date");
  });

  it("states a range, an open bound and an exact award once", () => {
    expect(formatAmountRange(5000, 9000, "EUR")).toBe("€5,000–€9,000");
    expect(formatAmountRange(5000, 5000, "EUR")).toBe("€5,000");
    expect(formatAmountRange(5000, null, "EUR")).toBe("€5,000+");
    expect(formatAmountRange(null, 9000, "EUR")).toBe("up to €9,000");
    expect(formatAmountRange(null, null, null)).toBe("");
  });

  it("keeps a currency it cannot format beside the number", () => {
    expect(formatAmountRange(1000, null, "EURO")).toBe("1,000 EURO+");
  });
});
