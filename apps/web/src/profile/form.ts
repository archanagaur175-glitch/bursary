/**
 * Turns the form's strings into the shared profile contract.
 *
 * A controlled form always holds strings, while the contract holds `null` for
 * "not stated" and numbers for the numeric answers. This module is the one
 * place that conversion happens, so a blank field can never become `0` and a
 * typed "3,5" is reported instead of quietly saved as `3`. Validation is the
 * same Zod schema the server action re-runs, so the client cannot admit a value
 * the server would reject.
 */
import {
  profileInputSchema,
  type LanguageTests,
  type Profile,
  type ProfileInputDraft,
} from "@bursary/schema";

export interface ProfileFormValues {
  readonly educationLevel: string;
  readonly citizenship: string;
  readonly residency: string;
  readonly studyCountries: readonly string[];
  readonly disciplines: readonly string[];
  readonly institutions: string;
  readonly studyLanguages: readonly string[];
  readonly gpa: string;
  readonly gpaScale: string;
  readonly age: string;
  readonly needBased: "" | "yes" | "no";
  /** Not rendered by the onboarding form, but kept so a save never wipes it. */
  readonly languageTests: LanguageTests | null;
}

export const EMPTY_PROFILE_FORM: ProfileFormValues = {
  educationLevel: "",
  citizenship: "",
  residency: "",
  studyCountries: [],
  disciplines: [],
  institutions: "",
  studyLanguages: [],
  gpa: "",
  gpaScale: "",
  age: "",
  needBased: "",
  languageTests: null,
};

function linesToList(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function profileToForm(profile: Profile | null): ProfileFormValues {
  if (!profile) return EMPTY_PROFILE_FORM;
  return {
    educationLevel: profile.educationLevel ?? "",
    citizenship: profile.citizenship ?? "",
    residency: profile.residency ?? "",
    studyCountries: profile.studyCountries ?? [],
    disciplines: profile.disciplines ?? [],
    institutions: (profile.institutions ?? []).join("\n"),
    studyLanguages: profile.studyLanguages ?? [],
    gpa: profile.gpa === null ? "" : String(profile.gpa),
    gpaScale: profile.gpaScale === null ? "" : String(profile.gpaScale),
    age: profile.age === null ? "" : String(profile.age),
    needBased: profile.needBased === null ? "" : profile.needBased ? "yes" : "no",
    languageTests: profile.languageTests,
  };
}

export type ProfileFormErrors = Partial<Record<keyof ProfileFormValues, string>>;

export type ProfileFormResult =
  | { readonly ok: true; readonly input: ProfileInputDraft }
  | { readonly ok: false; readonly errors: ProfileFormErrors };

const MESSAGES: Partial<Record<keyof ProfileFormValues, string>> = {
  gpa: "Enter a GPA between 0 and 100, or leave it blank.",
  gpaScale: "Enter the scale your GPA is out of, or leave it blank.",
  age: "Enter a whole age between 0 and 120, or leave it blank.",
  citizenship: "Pick the country on your passport, or leave it blank.",
  residency: "Pick where you live, or leave it blank.",
  studyCountries: "Pick at most 50 destinations.",
  disciplines: "Pick at most 50 fields.",
  institutions: "List at most 50 institutions, each under 160 characters.",
  studyLanguages: "Pick from the offered languages.",
};

function numberOrNull(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  return Number(trimmed);
}

function codeOrNull(raw: string): string | null {
  const trimmed = raw.trim().toUpperCase();
  return trimmed === "" ? null : trimmed;
}

export function toProfileInput(values: ProfileFormValues): ProfileFormResult {
  const candidate = {
    educationLevel: values.educationLevel === "" ? null : values.educationLevel,
    citizenship: codeOrNull(values.citizenship),
    residency: codeOrNull(values.residency),
    studyCountries: values.studyCountries.map((code) => code.toUpperCase()),
    disciplines: values.disciplines.map((name) => name.trim()).filter(Boolean),
    institutions: linesToList(values.institutions),
    studyLanguages: values.studyLanguages.map((code) => code.trim()).filter(Boolean),
    gpa: numberOrNull(values.gpa),
    gpaScale: numberOrNull(values.gpaScale),
    age: numberOrNull(values.age),
    needBased: values.needBased === "" ? null : values.needBased === "yes",
    languageTests: values.languageTests,
  };

  const parsed = profileInputSchema.safeParse(candidate);
  if (parsed.success) return { ok: true, input: parsed.data };

  const errors: ProfileFormErrors = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if (typeof key !== "string") continue;
    const field = key as keyof ProfileFormValues;
    errors[field] ??= MESSAGES[field] ?? issue.message;
  }
  return { ok: false, errors };
}
