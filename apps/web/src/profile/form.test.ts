import { describe, expect, it } from "vitest";

import { profileSchema, type Profile } from "@bursary/schema";

import { EMPTY_PROFILE_FORM, profileToForm, toProfileInput } from "./form";

const stored: Profile = profileSchema.parse({
  userId: "user_0123456789",
  educationLevel: "pg",
  citizenship: "DE",
  residency: null,
  studyCountries: ["DE", "NL"],
  disciplines: ["Engineering, manufacturing and construction"],
  institutions: ["University of Edinburgh"],
  studyLanguages: ["en", "de"],
  gpa: 3.55,
  gpaScale: 4,
  age: 24,
  needBased: false,
  languageTests: { ielts: 7.5 },
  createdAt: "2026-12-12T17:00:00.000Z",
  updatedAt: "2026-12-12T17:00:00.000Z",
});

describe("the profile form values", () => {
  it("starts every unanswered field empty, never zero", () => {
    expect(EMPTY_PROFILE_FORM.gpa).toBe("");
    expect(EMPTY_PROFILE_FORM.gpaScale).toBe("");
    expect(EMPTY_PROFILE_FORM.age).toBe("");
    expect(EMPTY_PROFILE_FORM.needBased).toBe("");
  });

  it("shows a stored row in the form's strings", () => {
    const values = profileToForm(stored);

    expect(values.educationLevel).toBe("pg");
    expect(values.gpa).toBe("3.55");
    expect(values.gpaScale).toBe("4");
    expect(values.age).toBe("24");
    expect(values.needBased).toBe("no");
    expect(values.studyCountries).toEqual(["DE", "NL"]);
    expect(values.institutions).toBe("University of Edinburgh");
    expect(values.studyLanguages).toEqual(["en", "de"]);
  });
});

describe("turning the form back into a profile", () => {
  const fill = (overrides: Partial<typeof EMPTY_PROFILE_FORM> = {}) => ({
    ...EMPTY_PROFILE_FORM,
    ...overrides,
  });

  it("keeps blanks as null rather than zero", () => {
    const result = toProfileInput(fill());

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.input.gpa).toBeNull();
    expect(result.input.age).toBeNull();
    expect(result.input.needBased).toBeNull();
    expect(result.input.citizenship).toBeNull();
    expect(result.input.studyCountries).toEqual([]);
  });

  it("accepts a fractional GPA within its scale", () => {
    const result = toProfileInput(fill({ gpa: "3.55", gpaScale: "4" }));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.input.gpa).toBe(3.55);
    expect(result.input.gpaScale).toBe(4);
  });

  it("reports a comma decimal instead of saving three", () => {
    const result = toProfileInput(fill({ gpa: "3,5", gpaScale: "4" }));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.gpa).toMatch(/GPA between 0 and 100/);
  });

  it("rejects a GPA above its own scale", () => {
    const result = toProfileInput(fill({ gpa: "4.5", gpaScale: "4" }));

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.gpa).toBeTruthy();
  });

  it("rejects a fractional age and an impossible one", () => {
    const fractional = toProfileInput(fill({ age: "22.5" }));
    const tooOld = toProfileInput(fill({ age: "121" }));

    expect(fractional.ok).toBe(false);
    expect(tooOld.ok).toBe(false);
  });

  it("uppercases a typed country code and keeps the three tri-state answers apart", () => {
    const yes = toProfileInput(fill({ citizenship: " de ", residency: "nl", needBased: "yes" }));
    const no = toProfileInput(fill({ needBased: "no" }));
    const unstated = toProfileInput(fill());

    expect(yes.ok && yes.input.citizenship).toBe("DE");
    expect(yes.ok && yes.input.residency).toBe("NL");
    expect(yes.ok && yes.input.needBased).toBe(true);
    expect(no.ok && no.input.needBased).toBe(false);
    expect(unstated.ok && unstated.input.needBased).toBeNull();
  });

  it("trims and drops empty discipline names", () => {
    const result = toProfileInput(fill({ disciplines: ["Education", "  Education  ", "   "] }));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.input.disciplines).toEqual(["Education", "Education"]);
  });

  it("splits institutions by line and drops blank lines", () => {
    const result = toProfileInput(
      fill({
        institutions: "  University of Edinburgh  \r\n\n  Trinity College Dublin\n   ",
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.input.institutions).toEqual([
      "University of Edinburgh",
      "Trinity College Dublin",
    ]);
  });

  it("trims study languages and reports one outside the offered list", () => {
    const valid = toProfileInput(fill({ studyLanguages: [" en ", "de"] }));
    const invalid = toProfileInput(fill({ studyLanguages: ["xx"] }));

    expect(valid.ok && valid.input.studyLanguages).toEqual(["en", "de"]);
    expect(invalid.ok).toBe(false);
    if (invalid.ok) return;
    expect(invalid.errors.studyLanguages).toMatch(/offered languages/);
  });

  it("carries language tests through a save the form does not show", () => {
    const result = toProfileInput(fill({ languageTests: { toefl: 110 } }));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.input.languageTests).toEqual({ toefl: 110 });
  });
});
