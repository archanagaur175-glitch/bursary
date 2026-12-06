import { describe, expect, it } from "vitest";

import { readTaxonomySeeds } from "./taxonomy.js";
import {
  assertInstitutionCountries,
  countrySeedListSchema,
  disciplineSeedSchema,
} from "./schemas.js";

const country = {
  code: "IN",
  alpha3: "IND",
  name: "India",
  region: "Asia",
  subregion: "Southern Asia",
  is_active: true,
};

describe("taxonomy seed contracts", () => {
  it("rejects duplicate country codes and unknown keys", () => {
    expect(countrySeedListSchema.safeParse([country, country]).success).toBe(false);
    expect(countrySeedListSchema.safeParse([{ ...country, alpha2: "IN" }]).success).toBe(false);
  });

  it("rejects a malformed ISCED-F code", () => {
    const discipline = { code: "5", name: "Natural sciences", broad_code: "05", broad_name: "Natural sciences" };
    expect(disciplineSeedSchema.safeParse(discipline).success).toBe(false);
  });

  it("rejects an institution whose country is not seeded", () => {
    expect(() =>
      assertInstitutionCountries(
        [
          {
            ror_id: "https://ror.org/05a28rw58",
            name: "ETH Zurich",
            country_code: "CH",
            homepage_url: "https://ethz.ch",
          },
        ],
        [country],
      ),
    ).toThrow(/CH/);
  });

  it("reads the committed seed files", async () => {
    const seeds = await readTaxonomySeeds();

    expect(seeds.countries.length).toBeGreaterThan(200);
    expect(seeds.countries.find((row) => row.code === "IN")?.alpha3).toBe("IND");
    expect(seeds.disciplines).toHaveLength(11);
    expect(seeds.disciplines.map((row) => row.code)).toContain("00");
    expect(seeds.institutions.length).toBeGreaterThan(0);
    expect(new Set(seeds.institutions.map((row) => row.ror_id)).size).toBe(seeds.institutions.length);
  });
});
