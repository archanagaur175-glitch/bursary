/**
 * The detail drawer's data contract and its eligibility checklist.
 *
 * The query in `detail-query.ts` fills this shape; everything here is pure so
 * the checklist can be tested without a database. A checklist row is one of
 * three honest states: the page states a value (`yes`), it explicitly rules
 * something out (`no`), or it never says (`unknown`). Null is never shown as
 * "no".
 */
import type {
  AwardType,
  EducationLevel,
  EffortLevel,
  Recurrence,
  ScholarshipStatus,
} from "@bursary/schema";

import { AWARD_TYPE_LABELS, countryName, EFFORT_LABELS, RECURRENCE_LABELS } from "../search/labels";

export interface EvidenceQuote {
  readonly fieldPath: string;
  readonly snippet: string;
  readonly sourceUrl: string;
}

export interface ScholarshipDetail {
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly providerName: string;
  readonly providerCountry: string;
  readonly providerUrl: string;
  readonly sourceUrl: string;
  readonly applyUrl: string | null;
  readonly awardType: AwardType;
  readonly amountMin: number | null;
  readonly amountMax: number | null;
  readonly currency: string | null;
  readonly valueText: string | null;
  readonly awardsCount: number | null;
  readonly effort: EffortLevel | null;
  readonly effortHoursEst: number | null;
  readonly status: ScholarshipStatus;
  readonly recurrence: Recurrence;
  readonly nextDeadline: string | null;
  readonly confidence: number;
  readonly lastVerifiedAt: string | null;
  readonly levels: readonly EducationLevel[];
  readonly citizenshipIn: readonly string[];
  readonly citizenshipNotIn: readonly string[];
  readonly residencyIn: readonly string[];
  readonly studyCountries: readonly string[];
  readonly institutions: readonly string[];
  readonly disciplines: readonly string[];
  readonly minGpa: number | null;
  readonly gpaScale: number | null;
  readonly ageMin: number | null;
  readonly ageMax: number | null;
  readonly needBased: boolean | null;
  readonly meritBased: boolean | null;
  readonly language: readonly string[];
  readonly notes: string | null;
  readonly evidence: readonly EvidenceQuote[];
}

export type ChecklistState = "yes" | "no" | "unknown";

export interface ChecklistItem {
  readonly id: string;
  readonly label: string;
  /** What the page says, in words; never a guess. */
  readonly value: string;
  readonly state: ChecklistState;
  /** Evidence paths that could prove this row; the first match is shown. */
  readonly evidenceFields: readonly string[];
}

const levelNames: Record<EducationLevel, string> = {
  hs: "High school",
  ug: "Undergraduate",
  pg: "Postgraduate",
  phd: "Doctorate",
};

const list = <T extends string>(
  values: readonly T[],
  name: (value: T) => string = (value) => value,
) => values.map(name).join(", ");

function ageValue(min: number | null, max: number | null): string {
  if (min !== null && max !== null) return `Age ${min}–${max}`;
  if (min !== null) return `Age ${min}+`;
  return `Up to ${max}`;
}

/**
 * The checklist the drawer renders under "Eligibility".
 *
 * Empty lists are "unknown", because the schema stores an absent requirement
 * as an empty array. `citizenship_in` is the one field where empty has a
 * documented meaning: open to everyone (D028), so it becomes a stated "yes"
 * unless `citizenship_not_in` names exclusions.
 */
export function eligibilityChecklist(detail: ScholarshipDetail): ChecklistItem[] {
  const items: ChecklistItem[] = [
    {
      id: "levels",
      label: "Study level",
      value:
        detail.levels.length > 0
          ? list(detail.levels, (level) => levelNames[level] ?? level)
          : "Not stated",
      state: detail.levels.length > 0 ? "yes" : "unknown",
      evidenceFields: ["eligibility.levels"],
    },
    {
      id: "citizenship",
      label: "Citizenship",
      value:
        detail.citizenshipIn.length > 0
          ? list(detail.citizenshipIn, countryName)
          : detail.citizenshipNotIn.length > 0
            ? `All citizens except ${list(detail.citizenshipNotIn, countryName)}`
            : "Open to all citizens",
      state: "yes",
      evidenceFields: ["eligibility.citizenship_in"],
    },
  ];

  if (detail.citizenshipNotIn.length > 0) {
    items.push({
      id: "citizenship-excluded",
      label: "Citizenship excluded",
      value: list(detail.citizenshipNotIn, countryName),
      state: "no",
      evidenceFields: ["eligibility.citizenship_not_in"],
    });
  }

  if (detail.residencyIn.length > 0) {
    items.push({
      id: "residency",
      label: "Residency",
      value: list(detail.residencyIn, countryName),
      state: "yes",
      evidenceFields: ["eligibility.residency_in"],
    });
  }

  items.push(
    {
      id: "study-countries",
      label: "Study in",
      value:
        detail.studyCountries.length > 0 ? list(detail.studyCountries, countryName) : "Not stated",
      state: detail.studyCountries.length > 0 ? "yes" : "unknown",
      evidenceFields: ["eligibility.study_countries"],
    },
    {
      id: "disciplines",
      label: "Field",
      value: detail.disciplines.length > 0 ? list(detail.disciplines) : "Not stated",
      state: detail.disciplines.length > 0 ? "yes" : "unknown",
      evidenceFields: ["eligibility.disciplines"],
    },
    {
      id: "institutions",
      label: "Institution",
      value: detail.institutions.length > 0 ? list(detail.institutions) : "Not stated",
      state: detail.institutions.length > 0 ? "yes" : "unknown",
      evidenceFields: ["eligibility.institutions"],
    },
    {
      id: "gpa",
      label: "Minimum GPA",
      value:
        detail.minGpa !== null
          ? `${detail.minGpa}${detail.gpaScale !== null ? ` / ${detail.gpaScale}` : ""}`
          : "Not stated",
      state: detail.minGpa !== null ? "yes" : "unknown",
      evidenceFields: ["eligibility.min_gpa"],
    },
    {
      id: "age",
      label: "Age",
      value:
        detail.ageMin !== null || detail.ageMax !== null
          ? ageValue(detail.ageMin, detail.ageMax)
          : "Not stated",
      state: detail.ageMin !== null || detail.ageMax !== null ? "yes" : "unknown",
      evidenceFields: ["eligibility.age_min", "eligibility.age_max"],
    },
    {
      id: "need",
      label: "Need-based",
      value: detail.needBased === null ? "Not stated" : detail.needBased ? "Yes" : "No",
      state: detail.needBased === null ? "unknown" : detail.needBased ? "yes" : "no",
      evidenceFields: ["eligibility.need_based"],
    },
    {
      id: "merit",
      label: "Merit-based",
      value: detail.meritBased === null ? "Not stated" : detail.meritBased ? "Yes" : "No",
      state: detail.meritBased === null ? "unknown" : detail.meritBased ? "yes" : "no",
      evidenceFields: ["eligibility.merit_based"],
    },
    {
      id: "language",
      label: "Language",
      value: detail.language.length > 0 ? list(detail.language) : "Not stated",
      state: detail.language.length > 0 ? "yes" : "unknown",
      evidenceFields: ["eligibility.language"],
    },
  );

  return items;
}

/** The first verbatim quote that proves a row, or null when none was stored. */
export function quoteFor(
  detail: ScholarshipDetail,
  fields: readonly string[],
): EvidenceQuote | null {
  for (const field of fields) {
    const quote = detail.evidence.find((entry) => entry.fieldPath === field);
    if (quote) return quote;
  }
  return null;
}

/** Human labels for the award's fixed columns, shared by the drawer and page. */
export const DETAIL_LABELS = {
  awardType: AWARD_TYPE_LABELS,
  effort: EFFORT_LABELS,
  recurrence: RECURRENCE_LABELS,
  levels: levelNames,
} as const;
