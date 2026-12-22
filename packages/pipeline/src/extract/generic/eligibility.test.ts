import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { buildCountryIndex, type CountryRecord } from "../../normalize/country.js";
import {
  countryCodesFromList,
  extractCountries,
  extractMerit,
  extractNeed,
  extractStudyCountries,
} from "./eligibility.js";

function loadIndex() {
  const url = new URL("../../../../db/seeds/countries.json", import.meta.url);
  const records = JSON.parse(readFileSync(url, "utf8")) as CountryRecord[];
  return buildCountryIndex(records);
}

const index = loadIndex();

describe("generic country extraction", () => {
  it("resolves comma and conjunction lists only when every part resolves", () => {
    expect(countryCodesFromList("Kenya, Uganda and Tanzania", index)).toEqual(["KE", "TZ", "UG"]);
    expect(countryCodesFromList("Kenya, Atlantis", index)).toBeNull();
    expect(countryCodesFromList("Trinidad and Tobago", index)).toEqual(["TT"]);
  });

  it("reads citizens of a list", () => {
    const result = extractCountries(
      "Citizens of Kenya, Uganda and Tanzania are eligible to apply.",
      index,
    );

    expect(result.citizenship?.codes).toEqual(["KE", "TZ", "UG"]);
    expect(result.citizenship?.snippet).toContain("Citizens of Kenya");
    expect(result.residency).toBeNull();
  });

  it("reads combined citizens and permanent residents in one sentence", () => {
    const result = extractCountries(
      "U.S. citizens and permanent residents are eligible for this fellowship.",
      index,
    );

    expect(result.citizenship?.codes).toEqual(["US"]);
    expect(result.residency?.codes).toEqual(["US"]);
  });

  it("reads demonyms and explicit residency wording", () => {
    expect(
      extractCountries("American citizens are eligible to apply.", index).citizenship?.codes,
    ).toEqual(["US"]);
    expect(
      extractCountries("Applicants must be residents of Canada.", index).residency?.codes,
    ).toEqual(["CA"]);
  });

  it("records exclusions without also claiming them as positives", () => {
    const result = extractCountries(
      "Citizens of China are not eligible. Canadian citizens are not eligible.",
      index,
    );

    expect(result.citizenshipNot?.codes).toEqual(["CA", "CN"]);
    expect(result.citizenship).toBeNull();
    expect(
      extractCountries("This scholarship is not open to citizens of Nigeria.", index).citizenshipNot
        ?.codes,
    ).toEqual(["NG"]);
  });

  it("reconciles conflicting sets to a common superset or null", () => {
    const superset = extractCountries(
      "Citizens of Kenya, Uganda and Tanzania are eligible. Citizens of Kenya are eligible.",
      index,
    );
    expect(superset.citizenship?.codes).toEqual(["KE", "TZ", "UG"]);

    const disjoint = extractCountries(
      "Citizens of Kenya are eligible. Citizens of Uganda are eligible.",
      index,
    );
    expect(disjoint.citizenship).toBeNull();
  });

  it("leaves ambiguous place names such as Georgia unresolved", () => {
    expect(countryCodesFromList("Georgia", index)).toBeNull();
    expect(
      extractCountries("Citizens of Georgia are eligible to apply.", index).citizenship,
    ).toBeNull();
  });
});

describe("generic study countries, merit and need", () => {
  it("claims study countries only from host rules", () => {
    const rules = [
      { code: "US", pattern: /\bUnited States\b/i },
      { code: "GB", pattern: /\bUnited Kingdom\b/i },
    ];

    expect(
      extractStudyCountries(
        "The award supports study in the United States or the United Kingdom.",
        rules,
      )?.codes,
    ).toEqual(["GB", "US"]);
    expect(extractStudyCountries("The award supports study abroad.", rules)).toBeNull();
    expect(
      extractStudyCountries("The award supports study in the United States.", undefined),
    ).toBeNull();
  });

  it("reads merit-based wording and its explicit negation", () => {
    expect(extractMerit("The fellowship recognises academic excellence.")).toMatchObject({
      value: true,
    });
    expect(extractMerit("The award is not based on academic merit.")).toMatchObject({
      value: false,
    });
    expect(extractMerit("The award is open to students in any field.")).toBeNull();
  });

  it("reads need-based wording and its explicit negation", () => {
    expect(extractNeed("Awarded on the basis of financial need.")).toMatchObject({
      value: true,
    });
    expect(
      extractNeed("This award is merit-based only and financial need is not considered."),
    ).toMatchObject({ value: false });
    expect(extractNeed("The award is open to students in any field.")).toBeNull();
  });

  it("skips breadcrumb noise and bare uppercase MERIT acronyms", () => {
    expect(
      extractMerit("The MERIT Scholarship supports outstanding students."),
    ).toBeNull();
    expect(extractMerit("This is a MERIT-BASED award.")).toMatchObject({ value: true });
    expect(
      extractNeed("Breadcrumb Home No income limits. The award is based on financial need.")
        ?.value,
    ).toBe(true);
  });

  it("reads possessive household income and explicit no-income-limit wording", () => {
    expect(
      extractNeed("Award priority is based on the household’s income.")?.value,
    ).toBe(true);
    expect(
      extractNeed("Selection considers the family's income and contribution.")?.value,
    ).toBe(true);
    expect(
      extractNeed("Household income must be less than or equal to this amount.")?.value,
    ).toBe(true);
    expect(extractNeed("There are no income limits for this scholarship.")?.value).toBe(false);
    expect(extractNeed("The scholarship has no family income limits.")?.value).toBe(false);
  });
});
