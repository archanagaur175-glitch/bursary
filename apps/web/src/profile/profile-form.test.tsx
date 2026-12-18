import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { profileSchema } from "@bursary/schema";

import { EMPTY_PROFILE_FORM, profileToForm } from "./form";
import { ProfileForm } from "./profile-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("./actions", () => ({ saveProfileAction: vi.fn() }));

const render = (initial = EMPTY_PROFILE_FORM) =>
  renderToStaticMarkup(<ProfileForm initial={initial} />);

describe("the onboarding form", () => {
  it("renders every section and keeps the fields optional", () => {
    const html = render();

    expect(html).toContain("About you");
    expect(html).toContain("What you want to study");
    expect(html).toContain("Funding situation");
    expect(html).toContain("Save and see matches");
    expect(html).toContain('href="/"');
    expect(html).toContain("Skip for now");
    // No field starts invalid, because nothing has been submitted yet.
    expect(html).not.toContain('aria-invalid="true"');
  });

  it("offers the eleven broad fields and twelve study languages as checkboxes", () => {
    const html = render();
    const checkboxes = html.match(/type="checkbox"/g) ?? [];

    expect(checkboxes).toHaveLength(23);
    expect(html).toContain("Health and welfare");
    expect(html).toContain("Japanese");
  });

  it("renders institutions as a textarea and study languages as a labelled picker", () => {
    const html = render();

    expect(html).toContain('id="institutions"');
    expect(html).toContain("<textarea");
    expect(html).toContain("Languages you study in");
    expect(html).toContain('id="study-languages-0"');
    expect(html).toContain("language test scores are separate");
  });

  it("offers citizenship, residence and a multi-select of destinations", () => {
    const html = render();

    expect(html).toContain('id="citizenship"');
    expect(html).toContain('id="residency"');
    expect(html).toContain('id="study-countries"');
    expect(html).toContain('multiple=""');
    expect(html).toContain('size="8"');
    // A placeholder plus every committed country on each single select.
    expect(html.match(/<option/g)?.length ?? 0).toBeGreaterThan(500);
  });

  it("asks the funding question with three honest answers", () => {
    const html = render();

    expect(html.match(/name="need-based"/g) ?? []).toHaveLength(3);
    expect(html).toContain("Prefer not to say");
    expect(html).toContain("It never excludes you");
  });

  it("shows a stored fractional GPA and the chosen answers", () => {
    const stored = profileSchema.parse({
      userId: "user_0123456789",
      educationLevel: "pg",
      citizenship: "DE",
      residency: "NL",
      studyCountries: ["DE"],
      disciplines: ["Education"],
      institutions: ["University of Edinburgh"],
      studyLanguages: ["en"],
      gpa: 3.55,
      gpaScale: 4,
      age: 24,
      needBased: false,
      languageTests: null,
      createdAt: "2026-12-12T17:00:00.000Z",
      updatedAt: "2026-12-12T17:00:00.000Z",
    });

    const html = render(profileToForm(stored));

    expect(html).toContain('value="3.55"');
    expect(html).toContain('value="4"');
    expect(html).toContain('value="24"');
    expect(html).toContain("University of Edinburgh");
    expect(html).toContain("checked");
  });
});
