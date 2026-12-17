/**
 * The tri-state matcher behind "why this matches".
 *
 * Every criterion returns one of three honest states: the profile and the award
 * agree (`match`), the award states something that rules the applicant out or
 * falls short (`mismatch`), or one side never said (`unknown`). Unknown earns no
 * weight and never rules anything out, because a missing answer is not a "no".
 *
 * Hard criteria decide eligibility: a mismatch excludes the award. Soft criteria
 * only move the score, because a study destination or field the applicant did
 * not choose is a preference, not a bar. The score is earned weight over the
 * weight the award could actually be scored on, so an award that states little
 * is not punished for the gap.
 */
import type { EducationLevel } from "@bursary/schema";

import {
  ageCheck,
  citizenshipCheck,
  CRITERIA,
  disciplineCheck,
  gpaCheck,
  institutionCheck,
  languageCheck,
  levelCheck,
  needCheck,
  residencyCheck,
  studyCountryCheck,
  type Check,
} from "./reasons";

export type MatchState = "match" | "mismatch" | "unknown";

/**
 * Weights sum to 100. Hard weights cover what a provider can require; soft
 * weights cover what an applicant wants. Residency is hard but only when the
 * award states a requirement, so most awards leave it unscored.
 */
export const MATCH_WEIGHTS = {
  level: 20,
  citizenship: 20,
  residency: 10,
  gpa: 10,
  age: 5,
  studyCountry: 10,
  discipline: 10,
  institution: 5,
  language: 5,
  need: 5,
} as const;

export type MatchCriterion = keyof typeof MATCH_WEIGHTS;

/** The stored profile fields the matcher reads, all nullable by design. */
export interface MatchProfile {
  readonly educationLevel: EducationLevel | null;
  readonly citizenship: string | null;
  readonly residency: string | null;
  readonly studyCountries: readonly string[] | null;
  readonly disciplines: readonly string[] | null;
  readonly institutions: readonly string[] | null;
  readonly studyLanguages: readonly string[] | null;
  readonly gpa: number | null;
  readonly gpaScale: number | null;
  readonly age: number | null;
  readonly needBased: boolean | null;
}

/** The eligibility fields the matcher reads, already mapped to camelCase. */
export interface MatchEligibility {
  readonly levels: readonly string[];
  readonly citizenshipIn: readonly string[];
  readonly citizenshipNotIn: readonly string[];
  readonly residencyIn: readonly string[];
  readonly studyCountries: readonly string[];
  readonly disciplines: readonly string[];
  readonly institutions: readonly string[];
  readonly language: readonly string[];
  readonly minGpa: number | null;
  readonly gpaScale: number | null;
  readonly ageMin: number | null;
  readonly ageMax: number | null;
  readonly needBased: boolean | null;
}

export interface MatchReason {
  readonly id: MatchCriterion;
  /** The criterion, not the award: "Study level", "Citizenship". */
  readonly label: string;
  /** What the two sides say, in words; never a verdict alone. */
  readonly detail: string;
  readonly state: MatchState;
  readonly weight: number;
  readonly hard: boolean;
}

export interface MatchResult {
  /** 0–100, or null when no criterion could be scored. */
  readonly score: number | null;
  readonly earned: number;
  readonly possible: number;
  readonly excluded: boolean;
  readonly reasons: readonly MatchReason[];
}

/** The checks in reading order; the score is the sum of the weights they add. */
const CHECKS: ReadonlyArray<readonly [MatchCriterion, Check]> = [
  ["level", levelCheck],
  ["citizenship", citizenshipCheck],
  ["residency", residencyCheck],
  ["gpa", gpaCheck],
  ["age", ageCheck],
  ["studyCountry", studyCountryCheck],
  ["discipline", disciplineCheck],
  ["institution", institutionCheck],
  ["language", languageCheck],
  ["need", needCheck],
];

/**
 * Scores one award against one profile. Pure: no database, no clock, no
 * locale-dependent formatting.
 */
export function evaluateMatch(profile: MatchProfile, eligibility: MatchEligibility): MatchResult {
  const reasons: MatchReason[] = [];
  let earned = 0;
  let possible = 0;
  let excluded = false;

  for (const [id, check] of CHECKS) {
    const { state, detail } = check(profile, eligibility);
    const { label, hard } = CRITERIA[id];
    const weight = MATCH_WEIGHTS[id];

    if (state !== "unknown") {
      possible += weight;
      if (state === "match") earned += weight;
      if (state === "mismatch" && hard) excluded = true;
    }
    reasons.push({ id, label, detail, state, weight, hard });
  }

  return {
    score: possible === 0 ? null : Math.round((earned / possible) * 100),
    earned,
    possible,
    excluded,
    reasons,
  };
}

/**
 * True when every field the matcher reads is unstated. A row with only
 * language-test scores is blank for matching purposes, so the page asks the
 * applicant to finish onboarding instead of showing a scoreless list.
 */
export function isMatchProfileBlank(profile: MatchProfile): boolean {
  return (
    profile.educationLevel === null &&
    profile.citizenship === null &&
    profile.residency === null &&
    (profile.studyCountries?.length ?? 0) === 0 &&
    (profile.disciplines?.length ?? 0) === 0 &&
    (profile.institutions?.length ?? 0) === 0 &&
    (profile.studyLanguages?.length ?? 0) === 0 &&
    profile.gpa === null &&
    profile.gpaScale === null &&
    profile.age === null &&
    profile.needBased === null
  );
}
