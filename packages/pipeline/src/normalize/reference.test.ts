import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { buildCountryIndex, normalizeCountry } from "./country.js";
import { buildDisciplineIndex, synonymTargets } from "./discipline.js";
import { buildInstitutionIndex, normalizeInstitution } from "./institution.js";
import type { CountryRecord } from "./country.js";
import type { DisciplineRecord } from "./discipline.js";
import type { InstitutionRecord } from "./institution.js";

function readSeed<T>(name: string): T {
  const url = new URL(`../../../db/seeds/${name}`, import.meta.url);
  return JSON.parse(readFileSync(url, "utf8")) as T;
}

describe("committed reference seeds", () => {
  it("normalises names from the 249-country seed", () => {
    const index = buildCountryIndex(readSeed<CountryRecord[]>("countries.json"));

    expect(normalizeCountry("United Kingdom", index)).toBe("GB");
    expect(normalizeCountry("United States", index)).toBe("US");
    expect(normalizeCountry("Germany", index)).toBe("DE");
    expect(normalizeCountry("India", index)).toBe("IN");
    expect(normalizeCountry("Republic of Korea", index)).toBe("KR");
    expect(normalizeCountry("Japan", index)).toBe("JP");
  });

  it("resolves institutions from the ROR subset", () => {
    const index = buildInstitutionIndex(readSeed<InstitutionRecord[]>("institutions.json"));

    expect(normalizeInstitution("University of Edinburgh", index)).toBe(
      "https://ror.org/01nrxwf90",
    );
    expect(normalizeInstitution("The University of Oxford", index)).toBe(
      "https://ror.org/052gg0110",
    );
  });

  it("keeps the discipline synonyms inside the seed's broad fields", () => {
    const index = buildDisciplineIndex(readSeed<DisciplineRecord[]>("disciplines.json"));
    const known = new Set(readSeed<DisciplineRecord[]>("disciplines.json").map((r) => r.broad_code));

    for (const target of synonymTargets()) expect(known.has(target)).toBe(true);
    expect(index.known.size).toBe(11);
  });
});
