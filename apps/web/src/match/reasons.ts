/**
 * What each criterion says, in words.
 *
 * One check per field, each returning a state and a sentence that names both
 * sides. Copy lives here so the evaluator stays a tally, and so a wording change
 * cannot accidentally change a score.
 */
import type { EducationLevel } from "@bursary/schema";

import { countryName, languageName, LEVEL_LABELS } from "../search/labels";

import type { MatchCriterion, MatchEligibility, MatchProfile, MatchState } from "./evaluate";

export interface ReasonCheck {
  readonly state: MatchState;
  readonly detail: string;
}

export type Check = (profile: MatchProfile, eligibility: MatchEligibility) => ReasonCheck;

export const CRITERIA: Record<MatchCriterion, { readonly label: string; readonly hard: boolean }> =
  {
    level: { label: "Study level", hard: true },
    citizenship: { label: "Citizenship", hard: true },
    residency: { label: "Residency", hard: true },
    gpa: { label: "GPA", hard: true },
    age: { label: "Age", hard: true },
    studyCountry: { label: "Study destination", hard: false },
    discipline: { label: "Field of study", hard: false },
    institution: { label: "Institution", hard: false },
    language: { label: "Language of study", hard: false },
    need: { label: "Need-based funding", hard: false },
  };

function joinNames(
  values: readonly string[],
  name: (value: string) => string = (value) => value,
  limit = 3,
): string {
  const shown = values.slice(0, limit).map(name);
  if (values.length <= limit) return shown.join(", ");
  return `${shown.join(", ")} and ${values.length - limit} more`;
}

function levelName(level: string): string {
  return LEVEL_LABELS[level as EducationLevel] ?? level;
}

function normalise(value: string): string {
  return value.trim().toLowerCase();
}

function hasStatedList(values: readonly string[] | null): boolean {
  return (values?.length ?? 0) > 0;
}

function overlap(
  profile: readonly string[] | null,
  award: readonly string[],
  key: (value: string) => string = normalise,
): string[] {
  if (!profile) return [];
  const wanted = new Set(profile.map(key));
  return award.filter((value) => wanted.has(key(value)));
}

/** A code and its plain name compare as the same language ("en" and "English"). */
function languageKey(value: string): string {
  return languageName(value).toLowerCase();
}

export const levelCheck: Check = (profile, eligibility) => {
  if (profile.educationLevel === null) {
    return { state: "unknown", detail: "You have not stated your study level." };
  }
  if (eligibility.levels.includes(profile.educationLevel)) {
    return {
      state: "match",
      detail: `Open at ${LEVEL_LABELS[profile.educationLevel]} level, where you are applying.`,
    };
  }
  return {
    state: "mismatch",
    detail: `Open at ${joinNames(eligibility.levels, levelName)} only; you are applying at ${
      LEVEL_LABELS[profile.educationLevel]
    } level.`,
  };
};

/** An empty `citizenship_in` with no exclusions is open to all (D028). */
export const citizenshipCheck: Check = (profile, eligibility) => {
  if (profile.citizenship === null) {
    return { state: "unknown", detail: "You have not stated your citizenship." };
  }
  if (eligibility.citizenshipNotIn.includes(profile.citizenship)) {
    return {
      state: "mismatch",
      detail: `The award excludes citizens of ${countryName(profile.citizenship)}.`,
    };
  }
  if (eligibility.citizenshipIn.length === 0) {
    return {
      state: "match",
      detail:
        eligibility.citizenshipNotIn.length === 0
          ? "The award states no citizenship restriction."
          : `Open to all citizens except ${joinNames(eligibility.citizenshipNotIn, countryName)}.`,
    };
  }
  if (eligibility.citizenshipIn.includes(profile.citizenship)) {
    return {
      state: "match",
      detail: `Citizens of ${countryName(profile.citizenship)} are named by the award.`,
    };
  }
  return {
    state: "mismatch",
    detail: `The award is limited to citizens of ${joinNames(
      eligibility.citizenshipIn,
      countryName,
    )}.`,
  };
};

export const residencyCheck: Check = (profile, eligibility) => {
  if (profile.residency === null) {
    return { state: "unknown", detail: "You have not stated your country of residence." };
  }
  if (eligibility.residencyIn.length === 0) {
    return { state: "unknown", detail: "The award states no residency requirement." };
  }
  if (eligibility.residencyIn.includes(profile.residency)) {
    return {
      state: "match",
      detail: `Residence in ${countryName(profile.residency)} is accepted.`,
    };
  }
  return {
    state: "mismatch",
    detail: `The award requires residence in ${joinNames(eligibility.residencyIn, countryName)}.`,
  };
};

/** Compared as a fraction of each scale, so 3.55/4 and 88/100 are comparable. */
export const gpaCheck: Check = (profile, eligibility) => {
  if (profile.gpa === null || profile.gpaScale === null || profile.gpaScale <= 0) {
    return { state: "unknown", detail: "You have not stated your GPA and its scale." };
  }
  if (eligibility.minGpa === null || eligibility.gpaScale === null || eligibility.gpaScale <= 0) {
    return { state: "unknown", detail: "The award states no minimum GPA." };
  }

  const detail = `Your ${profile.gpa} / ${profile.gpaScale}, against the stated minimum of ${eligibility.minGpa} / ${eligibility.gpaScale}`;
  return profile.gpa / profile.gpaScale >= eligibility.minGpa / eligibility.gpaScale
    ? { state: "match", detail: `${detail} — met.` }
    : { state: "mismatch", detail: `${detail} — below it.` };
};

export const ageCheck: Check = (profile, eligibility) => {
  if (profile.age === null) {
    return { state: "unknown", detail: "You have not stated your age." };
  }
  if (eligibility.ageMin === null && eligibility.ageMax === null) {
    return { state: "unknown", detail: "The award states no age limit." };
  }

  const min = eligibility.ageMin;
  const max = eligibility.ageMax;
  const within = (min === null || profile.age >= min) && (max === null || profile.age <= max);
  const stated =
    min !== null && max !== null
      ? `${min}–${max}`
      : min !== null
        ? `at least ${min}`
        : `at most ${max}`;

  return {
    state: within ? "match" : "mismatch",
    detail: `Age ${profile.age} against a stated limit of ${stated}.`,
  };
};

/** A preference, so a miss costs points without excluding. */
export const studyCountryCheck: Check = (profile, eligibility) => {
  if (!hasStatedList(profile.studyCountries)) {
    return { state: "unknown", detail: "You have not chosen any study destinations." };
  }
  if (eligibility.studyCountries.length === 0) {
    return { state: "unknown", detail: "The award does not name its study country." };
  }

  const shared = overlap(profile.studyCountries, eligibility.studyCountries);
  if (shared.length > 0) {
    return {
      state: "match",
      detail: `The award is in ${joinNames(shared, countryName)}, one of your chosen destinations.`,
    };
  }
  return {
    state: "mismatch",
    detail: `The award is in ${joinNames(
      eligibility.studyCountries,
      countryName,
    )}; you chose ${joinNames(profile.studyCountries ?? [], countryName)}.`,
  };
};

/** Also a preference. */
export const disciplineCheck: Check = (profile, eligibility) => {
  if (!hasStatedList(profile.disciplines)) {
    return { state: "unknown", detail: "You have not chosen a field of study." };
  }
  if (eligibility.disciplines.length === 0) {
    return { state: "unknown", detail: "The award does not name a field of study." };
  }

  const shared = overlap(profile.disciplines, eligibility.disciplines);
  return shared.length > 0
    ? {
        state: "match",
        detail: `The award names ${joinNames(shared)}, one of your chosen fields.`,
      }
    : {
        state: "mismatch",
        detail: `The award names ${joinNames(eligibility.disciplines)}, not your chosen field.`,
      };
};

export const institutionCheck: Check = (profile, eligibility) => {
  if (!hasStatedList(profile.institutions)) {
    return { state: "unknown", detail: "You have not named any institutions." };
  }
  if (eligibility.institutions.length === 0) {
    return { state: "unknown", detail: "The award does not name an institution." };
  }

  const shared = overlap(profile.institutions, eligibility.institutions);
  return shared.length > 0
    ? {
        state: "match",
        detail: `The award names ${joinNames(shared)}, one of your chosen institutions.`,
      }
    : {
        state: "mismatch",
        detail: `The award names ${joinNames(eligibility.institutions)}, not one of your chosen institutions.`,
      };
};

export const languageCheck: Check = (profile, eligibility) => {
  if (!hasStatedList(profile.studyLanguages)) {
    return { state: "unknown", detail: "You have not chosen any languages of study." };
  }
  if (eligibility.language.length === 0) {
    return { state: "unknown", detail: "The award does not state a language of study." };
  }

  const shared = overlap(profile.studyLanguages, eligibility.language, languageKey);
  return shared.length > 0
    ? {
        state: "match",
        detail: `The award states ${joinNames(shared, languageName)}, one of the languages you study in.`,
      }
    : {
        state: "mismatch",
        detail: `The award states ${joinNames(
          eligibility.language,
          languageName,
        )}; you chose ${joinNames(profile.studyLanguages ?? [], languageName)}.`,
      };
};

/** Only an award that is need-based asks the applicant a question. */
export const needCheck: Check = (profile, eligibility) => {
  if (profile.needBased === null) {
    return { state: "unknown", detail: "You have not said whether you need need-based funding." };
  }
  if (eligibility.needBased === null) {
    return { state: "unknown", detail: "The award does not state whether it is need-based." };
  }
  if (eligibility.needBased === false) {
    return {
      state: "unknown",
      detail: "The award is not need-based, so need does not change the fit.",
    };
  }
  return profile.needBased
    ? { state: "match", detail: "The award is need-based, and you said you need funding." }
    : {
        state: "mismatch",
        detail: "The award is need-based, but you said you do not need funding.",
      };
};
