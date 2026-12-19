import { describe, expect, it } from "vitest";

import { eligibilityChecklist, quoteFor, type ScholarshipDetail } from "./detail";

const detail = (overrides: Partial<ScholarshipDetail> = {}): ScholarshipDetail => ({
  slug: "example-award",
  title: "Example Global Award",
  summary: "A fully funded award for postgraduate study.",
  providerName: "Example Foundation",
  providerCountry: "DE",
  providerUrl: "https://example.org",
  sourceUrl: "https://example.org/scholarships/global",
  applyUrl: null,
  awardType: "full_ride",
  amountMin: null,
  amountMax: null,
  currency: null,
  valueText: null,
  awardsCount: null,
  effort: "essay",
  effortHoursEst: null,
  status: "active",
  recurrence: "annual",
  nextDeadline: null,
  confidence: 0.8,
  lastVerifiedAt: null,
  levels: [],
  citizenshipIn: [],
  citizenshipNotIn: [],
  residencyIn: [],
  studyCountries: [],
  institutions: [],
  disciplines: [],
  minGpa: null,
  gpaScale: null,
  ageMin: null,
  ageMax: null,
  needBased: null,
  meritBased: null,
  language: [],
  notes: null,
  evidence: [],
  ...overrides,
});

const item = (rows: ReturnType<typeof eligibilityChecklist>, id: string) => {
  const match = rows.find((row) => row.id === id);
  if (!match) throw new Error(`missing checklist item ${id}`);
  return match;
};

describe("the eligibility checklist", () => {
  it("says unknown for every absent field but treats citizenship as open", () => {
    const rows = eligibilityChecklist(detail());
    expect(item(rows, "citizenship")).toMatchObject({
      value: "Open to all citizens",
      state: "yes",
    });
    for (const id of [
      "levels",
      "study-countries",
      "disciplines",
      "institutions",
      "gpa",
      "age",
      "need",
      "merit",
      "language",
    ]) {
      expect(item(rows, id).state).toBe("unknown");
      expect(item(rows, id).value).toBe("Not stated");
    }
    expect(rows.some((row) => row.id === "citizenship-excluded")).toBe(false);
    expect(rows.some((row) => row.id === "residency")).toBe(false);
  });

  it("names every stated requirement in words", () => {
    const rows = eligibilityChecklist(
      detail({
        levels: ["pg", "phd"],
        citizenshipIn: ["IN"],
        studyCountries: ["IT", "DE"],
        disciplines: ["Engineering"],
        institutions: ["University of Bologna"],
        minGpa: 3.5,
        gpaScale: 4,
        ageMin: 18,
        ageMax: 29,
        needBased: true,
        language: ["English"],
      }),
    );
    expect(item(rows, "levels")).toMatchObject({
      value: "Postgraduate, Doctorate",
      state: "yes",
    });
    expect(item(rows, "citizenship")).toMatchObject({ value: "India", state: "yes" });
    expect(item(rows, "study-countries").value).toBe("Italy, Germany");
    expect(item(rows, "disciplines").value).toBe("Engineering");
    expect(item(rows, "institutions").value).toBe("University of Bologna");
    expect(item(rows, "gpa").value).toBe("3.5 / 4");
    expect(item(rows, "age").value).toBe("Age 18–29");
    expect(item(rows, "need").value).toBe("Yes");
    expect(item(rows, "language").value).toBe("English");
  });

  it("puts an explicit exclusion on its own row with a no", () => {
    const rows = eligibilityChecklist(detail({ citizenshipNotIn: ["CA"] }));
    expect(item(rows, "citizenship")).toMatchObject({
      value: "All citizens except Canada",
      state: "yes",
    });
    expect(item(rows, "citizenship-excluded")).toMatchObject({
      value: "Canada",
      state: "no",
    });
  });

  it("keeps an explicit false distinct from an unknown", () => {
    const rows = eligibilityChecklist(detail({ needBased: false, meritBased: null }));
    expect(item(rows, "need")).toMatchObject({ value: "No", state: "no" });
    expect(item(rows, "merit")).toMatchObject({ value: "Not stated", state: "unknown" });
  });

  it("formats an open age bound", () => {
    expect(item(eligibilityChecklist(detail({ ageMin: 18 })), "age").value).toBe("Age 18+");
    expect(item(eligibilityChecklist(detail({ ageMax: 29 })), "age").value).toBe("Up to 29");
  });
});

describe("evidence lookup", () => {
  const evidence = [
    { fieldPath: "eligibility.levels", snippet: "three master's programmes", sourceUrl: "s" },
    { fieldPath: "eligibility.study_countries", snippet: "L'Aquila and Hamburg", sourceUrl: "s" },
  ];

  it("returns the first stored quote for a row", () => {
    expect(
      quoteFor(detail({ evidence }), ["eligibility.age_min", "eligibility.levels"]),
    ).toMatchObject({ snippet: "three master's programmes" });
  });

  it("returns null when nothing was stored", () => {
    expect(quoteFor(detail({ evidence }), ["eligibility.min_gpa"])).toBeNull();
  });
});
