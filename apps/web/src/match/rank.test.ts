import { describe, expect, it } from "vitest";

import type { ScholarshipRow } from "../search/query";
import type { MatchEligibility, MatchProfile } from "./evaluate";
import type { MatchCandidate } from "./query";
import { rankMatches } from "./rank";

const profile: MatchProfile = {
  educationLevel: "pg",
  citizenship: "DE",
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

const eligibility: MatchEligibility = {
  levels: ["pg"],
  citizenshipIn: [],
  citizenshipNotIn: [],
  residencyIn: [],
  studyCountries: [],
  disciplines: [],
  institutions: [],
  language: [],
  minGpa: null,
  gpaScale: null,
  ageMin: null,
  ageMax: null,
  needBased: null,
};

function row(slug: string, title: string, nextDeadline: string | null = null): ScholarshipRow {
  return {
    slug,
    title,
    summary: "",
    providerName: "Provider",
    providerCountry: "DE",
    awardType: "grant",
    amountMin: null,
    amountMax: null,
    currency: null,
    valueText: null,
    effort: "short_form",
    status: "active",
    nextDeadline,
    confidence: 0.8,
    lastVerifiedAt: "2026-12-01",
    levels: ["pg"],
    studyCountries: [],
  };
}

function candidate(
  slug: string,
  title: string,
  award: Partial<MatchEligibility> = {},
  nextDeadline: string | null = null,
): MatchCandidate {
  return {
    row: row(slug, title, nextDeadline),
    eligibility: { ...eligibility, ...award },
  };
}

describe("the ranker", () => {
  it("keeps ruled-out awards out of the list and counts them", () => {
    const ranking = rankMatches(profile, [
      candidate("open", "Open award"),
      candidate("men-only", "Restricted award", { citizenshipIn: ["IN"] }),
    ]);
    expect(ranking.matches.map((entry) => entry.row.slug)).toEqual(["open"]);
    expect(ranking.ruledOut.map((entry) => entry.row.slug)).toEqual(["men-only"]);
  });

  it("puts the best fit first", () => {
    const precise: MatchProfile = {
      ...profile,
      studyCountries: ["DE"],
      disciplines: ["Education"],
    };
    const ranking = rankMatches(precise, [
      candidate("partial", "Partial fit", { studyCountries: ["FR"] }),
      candidate("full", "Full fit", { studyCountries: ["DE"], disciplines: ["Education"] }),
    ]);
    expect(ranking.ruledOut).toHaveLength(0);
    expect(ranking.matches.map((entry) => entry.row.slug)).toEqual(["full", "partial"]);
  });

  it("orders equal scores by the nearest stated deadline", () => {
    const ranking = rankMatches(profile, [
      candidate("later", "Later", {}, "2027-06-01"),
      candidate("sooner", "Sooner", {}, "2027-01-15"),
      candidate("unknown", "Unknown", {}, null),
    ]);
    expect(ranking.matches.map((entry) => entry.row.slug)).toEqual(["sooner", "later", "unknown"]);
  });

  it("breaks a deadline tie by title, then slug", () => {
    const ranking = rankMatches(profile, [
      candidate("b", "Beta", {}, "2027-01-15"),
      candidate("a", "Alpha", {}, "2027-01-15"),
      candidate("a2", "Alpha", {}, "2027-01-15"),
    ]);
    expect(ranking.matches.map((entry) => entry.row.slug)).toEqual(["a", "a2", "b"]);
  });

  it("does not mutate the candidate list", () => {
    const candidates = [candidate("b", "Beta"), candidate("a", "Alpha")];
    const before = candidates.map((entry) => entry.row.slug);
    rankMatches(profile, candidates);
    expect(candidates.map((entry) => entry.row.slug)).toEqual(before);
  });
});
