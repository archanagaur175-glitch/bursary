import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { COUNTRY_NAMES } from "../search/country-names";

import { LANGUAGE_LABELS } from "../search/labels";

import { COUNTRY_OPTIONS, DISCIPLINE_OPTIONS, LANGUAGE_OPTIONS } from "./options";

interface SeedDiscipline {
  readonly broad_name: string;
}

const seed = JSON.parse(
  readFileSync(new URL("../../../../packages/db/seeds/disciplines.json", import.meta.url), "utf8"),
) as SeedDiscipline[];

describe("onboarding options", () => {
  it("offers exactly the committed ISCED-F broad fields", () => {
    const fromSeed = [...new Set(seed.map((row) => row.broad_name))].sort();
    expect([...DISCIPLINE_OPTIONS].sort()).toEqual(fromSeed);
  });

  it("offers every country in the committed ISO map exactly once", () => {
    const codes = COUNTRY_OPTIONS.map((option) => option.code);
    expect(codes).toHaveLength(Object.keys(COUNTRY_NAMES).length);
    expect(new Set(codes).size).toBe(codes.length);
    expect(new Set(codes)).toEqual(new Set(Object.keys(COUNTRY_NAMES)));
  });

  it("offers every mapped language once with a label", () => {
    expect(LANGUAGE_OPTIONS.map((option) => option.code).sort()).toEqual(
      Object.keys(LANGUAGE_LABELS).sort(),
    );
    expect(LANGUAGE_OPTIONS.every((option) => option.label.length > 0)).toBe(true);
  });

  it("sorts by code unit so server and client agree without ICU", () => {
    const names = COUNTRY_OPTIONS.map((option) => option.name);
    const sorted = [...names].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    expect(names).toEqual(sorted);
  });
});
