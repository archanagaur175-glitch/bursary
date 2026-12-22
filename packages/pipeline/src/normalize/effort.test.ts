import { describe, expect, it } from "vitest";

import { classifyEffort } from "./effort.js";

describe("effort classifier", () => {
  it("recognises a portfolio or audition", () => {
    expect(classifyEffort("Submit a portfolio of recent work.")).toBe("full_portfolio");
    expect(classifyEffort("Shortlisted candidates attend an audition.")).toBe("full_portfolio");
  });

  it("recognises an essay with references", () => {
    expect(classifyEffort("Write an essay with a bibliography.")).toBe("essay_refs");
    expect(classifyEffort("A research proposal with references is required.")).toBe("essay_refs");
  });

  it("recognises a plain essay or statement", () => {
    expect(classifyEffort("Applicants submit a personal statement.")).toBe("essay");
    expect(classifyEffort("Write a 500-word essay.")).toBe("essay");
  });

  it("recognises a short form", () => {
    expect(classifyEffort("Answer the short answer questions.")).toBe("short_form");
    expect(classifyEffort("Upload a motivation letter.")).toBe("short_form");
  });

  it("recognises an explicit no-essay statement", () => {
    expect(classifyEffort("No essay is required.")).toBe("no_essay");
    expect(classifyEffort("No writing sample is needed.")).toBe("no_essay");
    expect(classifyEffort("Complete the online application form.")).toBe("no_essay");
  });

  it("does not infer no_essay from a bare application form in strict mode", () => {
    expect(classifyEffort("Complete the online application form.", { strict: true })).toBeNull();
    expect(classifyEffort("Submit the nomination form.", { strict: true })).toBeNull();
    expect(classifyEffort("No essay is required.", { strict: true })).toBe("no_essay");
    expect(classifyEffort("No writing is required.", { strict: true })).toBe("no_essay");
    expect(
      classifyEffort("Complete the application form and write an essay.", { strict: true }),
    ).toBe("essay");
  });

  it("lets an explicit essay outrank a form", () => {
    expect(classifyEffort("Complete the application form and write an essay.")).toBe("essay");
  });

  it("returns null when the page never describes the work", () => {
    expect(classifyEffort("Applications open in January.")).toBeNull();
    expect(classifyEffort("")).toBeNull();
    expect(classifyEffort(null)).toBeNull();
  });
});
