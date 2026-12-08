import { describe, expect, it } from "vitest";

import {
  buildDisciplineIndex,
  normalizeDiscipline,
  synonymTargets,
  type DisciplineRecord,
} from "./discipline.js";

const records: DisciplineRecord[] = [
  { code: "00", broad_code: "00", broad_name: "Generic programmes and qualifications" },
  { code: "01", broad_code: "01", broad_name: "Education" },
  { code: "02", broad_code: "02", broad_name: "Arts and humanities" },
  { code: "03", broad_code: "03", broad_name: "Social sciences, journalism and information" },
  { code: "04", broad_code: "04", broad_name: "Business, administration and law" },
  { code: "05", broad_code: "05", broad_name: "Natural sciences, mathematics and statistics" },
  { code: "06", broad_code: "06", broad_name: "Information and communication technologies" },
  { code: "07", broad_code: "07", broad_name: "Engineering, manufacturing and construction" },
  { code: "08", broad_code: "08", broad_name: "Agriculture, forestry, fisheries and veterinary" },
  { code: "09", broad_code: "09", broad_name: "Health and welfare" },
  { code: "10", broad_code: "10", broad_name: "Services" },
].map((record) => ({ ...record, name: record.broad_name }));

const index = buildDisciplineIndex(records);

describe("discipline normaliser", () => {
  it("matches a broad code or broad name", () => {
    expect(normalizeDiscipline("07", index)).toBe("07");
    expect(normalizeDiscipline("Engineering, manufacturing and construction", index)).toBe("07");
    expect(normalizeDiscipline("health and welfare", index)).toBe("09");
  });

  it("matches common field words", () => {
    expect(normalizeDiscipline("Engineering", index)).toBe("07");
    expect(normalizeDiscipline("Computer Science", index)).toBe("06");
    expect(normalizeDiscipline("Nursing", index)).toBe("09");
    expect(normalizeDiscipline("Law", index)).toBe("04");
    expect(normalizeDiscipline("Economics", index)).toBe("03");
    expect(normalizeDiscipline("Mathematics", index)).toBe("05");
    expect(normalizeDiscipline("Education", index)).toBe("01");
    expect(normalizeDiscipline("Agriculture", index)).toBe("08");
    expect(normalizeDiscipline("Tourism", index)).toBe("10");
    expect(normalizeDiscipline("History", index)).toBe("02");
  });

  it("prefers the longest synonym", () => {
    expect(normalizeDiscipline("software engineering", index)).toBe("06");
    expect(normalizeDiscipline("engineering", index)).toBe("07");
  });

  it("returns null for an unlisted field", () => {
    expect(normalizeDiscipline("underwater basket weaving", index)).toBeNull();
    expect(normalizeDiscipline("", index)).toBeNull();
    expect(normalizeDiscipline(null, index)).toBeNull();
  });

  it("keeps every synonym pointing at a broad field", () => {
    const known = new Set(records.map((record) => record.broad_code));
    for (const target of synonymTargets()) {
      expect(known.has(target)).toBe(true);
    }
  });
});
