import { describe, expect, it } from "vitest";

import { extractLevels } from "./levels.js";

describe("generic level extraction", () => {
  it("reads US and international level wording", () => {
    expect(extractLevels("Open to high school seniors graduating in 2027.")?.levels).toEqual([
      "hs",
    ]);
    expect(
      extractLevels("The award supports undergraduate and master's students.")?.levels,
    ).toEqual(["ug", "pg"]);
    expect(extractLevels("Scholarships for PhD study at the University.")?.levels).toEqual(["phd"]);
    expect(
      extractLevels("Awards are open to postgraduate taught and PhD applicants.")?.levels,
    ).toEqual(["pg", "phd"]);
    expect(extractLevels("Open to master's and doctoral candidates.")?.levels).toEqual([
      "pg",
      "phd",
    ]);
  });

  it("ignores prior-degree exclusions, widening access and document lists", () => {
    expect(
      extractLevels("Applicants who already hold a master's degree are not eligible."),
    ).toBeNull();
    expect(
      extractLevels(
        "The College is committed to widening access to postgraduate study. Awards support PhD students.",
      )?.levels,
    ).toEqual(["phd"]);
    expect(
      extractLevels(
        "Guidance for applicants (51.89 KB / DOCX). The University offers doctoral fellowships.",
      )?.levels,
    ).toEqual(["phd"]);
  });

  it("returns null when no sentence states a level", () => {
    expect(extractLevels("A scholarship for study at the University.")).toBeNull();
  });

  it("only claims levels the bounded snippet itself states", () => {
    const text =
      "Scholarships for PhD study at the University of Edinburgh. " +
      "The University also offers postgraduate taught programmes across many schools today.";
    const claim = extractLevels(text);

    expect(claim?.levels).toEqual(["phd"]);
    expect(claim?.snippet).toContain("PhD");
    expect(claim?.snippet).not.toContain("postgraduate taught");
  });
});
