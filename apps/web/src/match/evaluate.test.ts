import { describe, expect, it } from "vitest";

import {
  evaluateMatch,
  isMatchProfileBlank,
  type MatchCriterion,
  type MatchEligibility,
  type MatchProfile,
} from "./evaluate";

const profile: MatchProfile = {
  educationLevel: "pg",
  citizenship: "DE",
  residency: "NL",
  studyCountries: ["NL"],
  disciplines: ["Education"],
  institutions: ["University of Edinburgh"],
  studyLanguages: ["en"],
  gpa: 3.5,
  gpaScale: 4,
  age: 24,
  needBased: false,
};

const eligibility: MatchEligibility = {
  levels: ["pg"],
  citizenshipIn: [],
  citizenshipNotIn: [],
  residencyIn: ["NL"],
  studyCountries: ["NL"],
  disciplines: ["Education"],
  institutions: ["University of Edinburgh"],
  language: ["en"],
  minGpa: 3,
  gpaScale: 4,
  ageMin: null,
  ageMax: null,
  needBased: null,
};

const evaluate = (overrides: Partial<MatchProfile> = {}, award: Partial<MatchEligibility> = {}) =>
  evaluateMatch({ ...profile, ...overrides }, { ...eligibility, ...award });

function reason(result: ReturnType<typeof evaluate>, id: MatchCriterion) {
  const found = result.reasons.find((entry) => entry.id === id);
  if (!found) throw new Error(`no reason for ${id}`);
  return found;
}

describe("the matcher's score", () => {
  it("awards every point when the profile and the award agree", () => {
    const result = evaluate();
    expect(result.earned).toBe(90);
    expect(result.possible).toBe(90);
    expect(result.score).toBe(100);
    expect(result.excluded).toBe(false);
  });

  it("scores only the criteria the award can be scored on", () => {
    const result = evaluate({}, { residencyIn: [], minGpa: null, studyCountries: [] });
    expect(result.possible).toBe(60);
    expect(result.earned).toBe(60);
    expect(result.score).toBe(100);
  });

  it("returns no score when nothing can be compared", () => {
    const blank: MatchProfile = {
      educationLevel: null,
      citizenship: null,
      residency: null,
      studyCountries: [],
      disciplines: [],
      institutions: [],
      studyLanguages: [],
      gpa: null,
      gpaScale: null,
      age: null,
      needBased: null,
    };
    const result = evaluateMatch(blank, eligibility);
    expect(result.score).toBeNull();
    expect(result.possible).toBe(0);
    expect(result.excluded).toBe(false);
  });

  it("names every criterion in a stable order", () => {
    expect(evaluate().reasons.map((entry) => entry.id)).toEqual([
      "level",
      "citizenship",
      "residency",
      "gpa",
      "age",
      "studyCountry",
      "discipline",
      "institution",
      "language",
      "need",
    ]);
  });
});

describe("study level", () => {
  it("matches a level the award lists", () => {
    expect(reason(evaluate(), "level")).toMatchObject({ state: "match", weight: 20, hard: true });
  });

  it("rules out a level the award does not list", () => {
    const result = evaluate({ educationLevel: "ug" });
    expect(reason(result, "level").state).toBe("mismatch");
    expect(result.excluded).toBe(true);
    expect(result.earned).toBe(70);
  });

  it("stays unknown when the applicant never answered", () => {
    const result = evaluate({ educationLevel: null });
    expect(reason(result, "level").state).toBe("unknown");
    expect(result.excluded).toBe(false);
    expect(result.possible).toBe(70);
  });
});

describe("citizenship", () => {
  it("treats an empty list with no exclusions as open to everyone", () => {
    expect(reason(evaluate(), "citizenship")).toMatchObject({ state: "match", weight: 20 });
  });

  it("matches a citizen the award names", () => {
    expect(reason(evaluate({}, { citizenshipIn: ["DE", "FR"] }), "citizenship").state).toBe(
      "match",
    );
  });

  it("rules out a citizen the award does not name", () => {
    const result = evaluate({ citizenship: "DE" }, { citizenshipIn: ["IN"] });
    expect(reason(result, "citizenship").state).toBe("mismatch");
    expect(result.excluded).toBe(true);
  });

  it("rules out a citizen the award explicitly excludes", () => {
    const result = evaluate({ citizenship: "DE" }, { citizenshipNotIn: ["DE", "AT"] });
    expect(reason(result, "citizenship").state).toBe("mismatch");
    expect(result.excluded).toBe(true);
  });

  it("matches a citizen who is not in the exclusion list", () => {
    const result = evaluate({ citizenship: "DE" }, { citizenshipNotIn: ["US"] });
    expect(reason(result, "citizenship").state).toBe("match");
    expect(result.excluded).toBe(false);
  });
});

describe("residency and GPA", () => {
  it("leaves residency unscored when the award states no requirement", () => {
    const result = evaluate({}, { residencyIn: [] });
    expect(reason(result, "residency").state).toBe("unknown");
    expect(result.possible).toBe(80);
  });

  it("rules out a different country of residence", () => {
    const result = evaluate({ residency: "DE" });
    expect(reason(result, "residency").state).toBe("mismatch");
    expect(result.excluded).toBe(true);
  });

  it("compares GPAs across different scales", () => {
    const result = evaluate({ gpa: 88, gpaScale: 100 }, { minGpa: 3.5, gpaScale: 4 });
    expect(reason(result, "gpa").state).toBe("match");
    expect(result.excluded).toBe(false);
  });

  it("rules out a GPA below the stated minimum", () => {
    const result = evaluate({ gpa: 2.9, gpaScale: 4 }, { minGpa: 3.5, gpaScale: 4 });
    expect(reason(result, "gpa").state).toBe("mismatch");
    expect(result.excluded).toBe(true);
  });

  it("stays unknown when either side has no scale to compare", () => {
    expect(reason(evaluate({ gpa: null }, {}), "gpa").state).toBe("unknown");
    expect(reason(evaluate({ gpaScale: 0 }, {}), "gpa").state).toBe("unknown");
    expect(reason(evaluate({}, { minGpa: null, gpaScale: null }), "gpa").state).toBe("unknown");
  });
});

describe("age", () => {
  it("matches within a stated range", () => {
    const result = evaluate({ age: 24 }, { ageMin: 18, ageMax: 29 });
    expect(reason(result, "age").state).toBe("match");
    expect(reason(result, "age").detail).toContain("18–29");
  });

  it("rules out an age past the maximum", () => {
    const result = evaluate({ age: 35 }, { ageMin: null, ageMax: 29 });
    expect(reason(result, "age").state).toBe("mismatch");
    expect(result.excluded).toBe(true);
  });

  it("stays unknown when the award states no limit", () => {
    const result = evaluate({ age: 24 }, { ageMin: null, ageMax: null });
    expect(reason(result, "age").state).toBe("unknown");
  });
});

describe("soft preferences", () => {
  it("costs points without excluding when the destination differs", () => {
    const result = evaluate({ studyCountries: ["FR"] });
    expect(reason(result, "studyCountry").state).toBe("mismatch");
    expect(reason(result, "studyCountry").hard).toBe(false);
    expect(result.excluded).toBe(false);
    expect(result.score).toBe(89);
  });

  it("costs points without excluding when the field differs", () => {
    const result = evaluate({ disciplines: ["Engineering and technology"] });
    expect(reason(result, "discipline").state).toBe("mismatch");
    expect(result.excluded).toBe(false);
  });

  it("compares fields case-insensitively", () => {
    const result = evaluate({ disciplines: ["education"] });
    expect(reason(result, "discipline").state).toBe("match");
  });

  it("leaves a preference unscored when the award does not state it", () => {
    const result = evaluate({}, { disciplines: [], studyCountries: [] });
    expect(reason(result, "discipline").state).toBe("unknown");
    expect(reason(result, "studyCountry").state).toBe("unknown");
  });

  it("matches need when both sides say the award is need-based", () => {
    const result = evaluate({ needBased: true }, { needBased: true });
    expect(reason(result, "need").state).toBe("match");
  });

  it("costs points without excluding when a need-based award meets an applicant without need", () => {
    const result = evaluate({ needBased: false }, { needBased: true });
    expect(reason(result, "need").state).toBe("mismatch");
    expect(result.excluded).toBe(false);
    expect(result.score).toBe(95);
  });

  it("does not score need against an award that is not need-based", () => {
    const result = evaluate({ needBased: true }, { needBased: false });
    expect(reason(result, "need").state).toBe("unknown");
  });
});

describe("institutions and languages of study", () => {
  it("matches a named institution case-insensitively", () => {
    const result = evaluate({ institutions: ["university of edinburgh"] });
    expect(reason(result, "institution")).toMatchObject({
      state: "match",
      weight: 5,
      hard: false,
    });
  });

  it("costs points without excluding for a different institution", () => {
    const result = evaluate({ institutions: ["Trinity College Dublin"] });
    expect(reason(result, "institution").state).toBe("mismatch");
    expect(result.excluded).toBe(false);
  });

  it("leaves an institution unscored when either side is silent", () => {
    expect(reason(evaluate({ institutions: [] }), "institution").state).toBe("unknown");
    expect(reason(evaluate({}, { institutions: [] }), "institution").state).toBe("unknown");
  });

  it("matches a stated language by code or plain name", () => {
    expect(reason(evaluate({ studyLanguages: ["en"] }), "language").state).toBe("match");
    expect(reason(evaluate({}, { language: ["English"] }), "language").state).toBe("match");
  });

  it("costs points without excluding for a different language of study", () => {
    const result = evaluate({ studyLanguages: ["de"] });
    expect(reason(result, "language")).toMatchObject({
      state: "mismatch",
      weight: 5,
      hard: false,
    });
    expect(result.excluded).toBe(false);
    expect(reason(result, "language").detail).toContain("German");
  });

  it("leaves a language unscored when either side is silent", () => {
    expect(reason(evaluate({ studyLanguages: [] }), "language").state).toBe("unknown");
    expect(reason(evaluate({}, { language: [] }), "language").state).toBe("unknown");
  });
});

describe("a blank profile", () => {
  it("is recognised before any award is scored", () => {
    expect(
      isMatchProfileBlank({
        educationLevel: null,
        citizenship: null,
        residency: null,
        studyCountries: [],
        disciplines: [],
        institutions: [],
        studyLanguages: [],
        gpa: null,
        gpaScale: null,
        age: null,
        needBased: null,
      }),
    ).toBe(true);
  });

  it("is false as soon as one answer exists", () => {
    expect(isMatchProfileBlank({ ...profile, studyCountries: null, disciplines: null })).toBe(
      false,
    );
  });

  it("counts a named institution or a study language as an answer", () => {
    const blank: MatchProfile = {
      educationLevel: null,
      citizenship: null,
      residency: null,
      studyCountries: [],
      disciplines: [],
      institutions: [],
      studyLanguages: [],
      gpa: null,
      gpaScale: null,
      age: null,
      needBased: null,
    };
    expect(isMatchProfileBlank({ ...blank, institutions: ["University of Edinburgh"] })).toBe(
      false,
    );
    expect(isMatchProfileBlank({ ...blank, studyLanguages: ["en"] })).toBe(false);
  });
});
