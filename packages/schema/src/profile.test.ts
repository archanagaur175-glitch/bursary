import { describe, expect, it } from "vitest";

import { DEFAULT_PROFILE_INPUT, profileInputSchema, profileSchema } from "./profile.js";

describe("profile input contract", () => {
  it("fills an untouched profile with nulls and empty lists, never zeros", () => {
    const parsed = profileInputSchema.parse({});

    expect(parsed).toEqual(DEFAULT_PROFILE_INPUT);
    expect(parsed.educationLevel).toBeNull();
    expect(parsed.citizenship).toBeNull();
    expect(parsed.gpa).toBeNull();
    expect(parsed.needBased).toBeNull();
    expect(parsed.languageTests).toBeNull();
    expect(parsed.studyCountries).toEqual([]);
    expect(parsed.disciplines).toEqual([]);
    expect(parsed.institutions).toEqual([]);
    expect(parsed.studyLanguages).toEqual([]);
  });

  it("accepts institutions as trimmed text and languages from the offered codes", () => {
    const parsed = profileInputSchema.parse({
      institutions: ["  University of Edinburgh  "],
      studyLanguages: ["en", "de"],
    });

    expect(parsed.institutions).toEqual(["University of Edinburgh"]);
    expect(parsed.studyLanguages).toEqual(["en", "de"]);
  });

  it("rejects a language code outside the offered list and overlong lists", () => {
    expect(profileInputSchema.safeParse({ studyLanguages: ["xx"] }).success).toBe(false);
    expect(profileInputSchema.safeParse({ studyLanguages: ["EN"] }).success).toBe(false);
    expect(
      profileInputSchema.safeParse({ institutions: Array.from({ length: 51 }, () => "School") })
        .success,
    ).toBe(false);
    expect(profileInputSchema.safeParse({ institutions: ["   "] }).success).toBe(false);
  });

  it("keeps a fractional GPA against its scale", () => {
    const parsed = profileInputSchema.parse({ gpa: 3.55, gpaScale: 4 });

    expect(parsed.gpa).toBe(3.55);
    expect(parsed.gpaScale).toBe(4);
  });

  it("rejects an inverted GPA pair", () => {
    expect(profileInputSchema.safeParse({ gpa: 4.5, gpaScale: 4 }).success).toBe(false);
  });

  it("accepts one half of the GPA pair without the other", () => {
    expect(profileInputSchema.safeParse({ gpa: 88 }).success).toBe(true);
    expect(profileInputSchema.safeParse({ gpaScale: 4 }).success).toBe(true);
  });

  it("validates ISO codes and refuses lowercase or three-letter ones", () => {
    expect(profileInputSchema.safeParse({ citizenship: "de", residency: "DEU" }).success).toBe(
      false,
    );
    expect(profileInputSchema.safeParse({ citizenship: "DE", residency: "AT" }).success).toBe(true);
    expect(profileInputSchema.safeParse({ studyCountries: ["DE", "de"] }).success).toBe(false);
  });

  it("keeps language test names and rejects impossible scores", () => {
    const parsed = profileInputSchema.parse({
      languageTests: { "ielts-academic": 7.5, toefl: 110 },
    });

    expect(parsed.languageTests).toEqual({ "ielts-academic": 7.5, toefl: 110 });
    expect(profileInputSchema.safeParse({ languageTests: { ielts: -1 } }).success).toBe(false);
    expect(profileInputSchema.safeParse({ languageTests: { "": 7 } }).success).toBe(false);
  });

  it("rejects an unknown key rather than storing it", () => {
    const result = profileInputSchema.safeParse({ favouriteColour: "green" });
    expect(result.success).toBe(false);
  });

  it("rejects an age outside a human range", () => {
    expect(profileInputSchema.safeParse({ age: 12.5 }).success).toBe(false);
    expect(profileInputSchema.safeParse({ age: 121 }).success).toBe(false);
    expect(profileInputSchema.safeParse({ age: 22 }).success).toBe(true);
  });
});

describe("stored profile contract", () => {
  const row = {
    userId: "user_0123456789",
    educationLevel: "pg",
    citizenship: "DE",
    residency: null,
    studyCountries: ["DE", "NL"],
    disciplines: null,
    gpa: 3.5,
    gpaScale: 4,
    age: null,
    needBased: false,
    languageTests: { ielts: 7 },
    createdAt: "2026-12-12T17:00:00.000Z",
    updatedAt: "2026-12-12T17:00:00.000Z",
  };

  it("accepts a half-answered row with nullable lists", () => {
    const parsed = profileSchema.parse(row);

    expect(parsed.disciplines).toBeNull();
    expect(parsed.institutions).toBeNull();
    expect(parsed.studyLanguages).toBeNull();
    expect(parsed.residency).toBeNull();
    expect(parsed.studyCountries).toEqual(["DE", "NL"]);
  });

  it("accepts stated institutions and study languages on a stored row", () => {
    const parsed = profileSchema.parse({
      ...row,
      institutions: ["University of Edinburgh"],
      studyLanguages: ["en", "ja"],
    });

    expect(parsed.institutions).toEqual(["University of Edinburgh"]);
    expect(parsed.studyLanguages).toEqual(["en", "ja"]);
  });

  it("requires the user id and both timestamps", () => {
    expect(profileSchema.safeParse({ ...row, userId: "" }).success).toBe(false);
    expect(profileSchema.safeParse({ ...row, createdAt: undefined }).success).toBe(false);
    expect(profileSchema.safeParse({ ...row, updatedAt: "yesterday" }).success).toBe(false);
  });
});
