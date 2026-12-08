import { describe, expect, it } from "vitest";

import { buildInstitutionIndex, normalizeInstitution } from "./institution.js";

const edinburgh = "https://ror.org/01nrxwf90";
const index = buildInstitutionIndex([
  { ror_id: edinburgh, name: "University of Edinburgh", country_code: "GB" },
  { ror_id: "https://ror.org/052gg0110", name: "University of Oxford", country_code: "GB" },
  { ror_id: "https://ror.org/02e7b5302", name: "Nanyang Technological University" },
]);

describe("institution normaliser", () => {
  it("matches an exact name", () => {
    expect(normalizeInstitution("University of Edinburgh", index)).toBe(edinburgh);
  });

  it("ignores a leading The and word order", () => {
    expect(normalizeInstitution("The University of Edinburgh", index)).toBe(edinburgh);
    expect(normalizeInstitution("Edinburgh, University of", index)).toBe(edinburgh);
  });

  it("normalises case and punctuation", () => {
    expect(normalizeInstitution("NANYANG technological university", index)).toBe(
      "https://ror.org/02e7b5302",
    );
  });

  it("returns null rather than guessing", () => {
    expect(normalizeInstitution("University of Somewhere", index)).toBeNull();
    expect(normalizeInstitution("", index)).toBeNull();
    expect(normalizeInstitution(null, index)).toBeNull();
  });

  it("rejects a non-ROR id in the reference list", () => {
    expect(() => buildInstitutionIndex([{ ror_id: "university-1", name: "Example" }])).toThrow(
      /ROR URL/,
    );
  });
});
