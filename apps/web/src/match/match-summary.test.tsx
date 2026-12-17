import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { evaluateMatch, type MatchEligibility, type MatchProfile } from "./evaluate";
import { fitTone, MatchSummary } from "./match-summary";

const profile: MatchProfile = {
  educationLevel: "pg",
  citizenship: "DE",
  residency: "NL",
  studyCountries: [],
  disciplines: [],
  institutions: [],
  studyLanguages: [],
  gpa: 3.5,
  gpaScale: 4,
  age: null,
  needBased: null,
};

const eligibility: MatchEligibility = {
  levels: ["pg"],
  citizenshipIn: [],
  citizenshipNotIn: [],
  residencyIn: ["NL"],
  studyCountries: [],
  disciplines: [],
  institutions: [],
  language: [],
  minGpa: 3,
  gpaScale: 4,
  ageMin: null,
  ageMax: null,
  needBased: null,
};

describe("the fit summary", () => {
  it("states the score and the weight it was scored on", () => {
    const html = renderToStaticMarkup(
      <MatchSummary result={evaluateMatch(profile, eligibility)} />,
    );
    expect(html).toContain("Fit 100/100");
    expect(html).toContain("Scored on the 60 points this award states.");
  });

  it("lists what fits and what is still unknown", () => {
    const html = renderToStaticMarkup(
      <MatchSummary result={evaluateMatch(profile, eligibility)} />,
    );
    expect(html).toContain("What fits");
    expect(html).toContain("Not enough information");
    expect(html).not.toContain("Where it falls short");
    expect(html).toContain("Study level:");
    expect(html).toContain("You have not stated your age.");
  });

  it("names a soft gap without claiming a rule-out", () => {
    const html = renderToStaticMarkup(
      <MatchSummary
        result={evaluateMatch(
          { ...profile, studyCountries: ["DE"] },
          { ...eligibility, studyCountries: ["FR"] },
        )}
      />,
    );
    expect(html).toContain("Where it falls short");
    expect(html).toContain("The award is in France; you chose Germany.");
  });

  it("says when there is nothing to score", () => {
    const blank: MatchProfile = {
      ...profile,
      educationLevel: null,
      citizenship: null,
      residency: null,
      gpa: null,
      gpaScale: null,
    };
    const html = renderToStaticMarkup(<MatchSummary result={evaluateMatch(blank, eligibility)} />);
    expect(html).toContain("Fit not scored");
    expect(html).toContain("Not enough answers to score this award.");
  });

  it("uses a native details element, openable without JavaScript", () => {
    const html = renderToStaticMarkup(
      <MatchSummary result={evaluateMatch(profile, eligibility)} />,
    );
    expect(html).toContain("<details");
    expect(html).toContain("<summary");
  });
});

describe("fit tones", () => {
  it("maps the score to a tone without inventing precision", () => {
    expect(fitTone(100)).toBe("success");
    expect(fitTone(75)).toBe("success");
    expect(fitTone(74)).toBe("accent");
    expect(fitTone(50)).toBe("accent");
    expect(fitTone(49)).toBe("neutral");
    expect(fitTone(null)).toBe("neutral");
  });
});
