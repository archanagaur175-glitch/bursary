import { describe, expect, it } from "vitest";

import { toSavedFilterInput } from "./form";

describe("the saved-filter form", () => {
  it("keeps the filter the page is showing and resets the page number", () => {
    const parsed = toSavedFilterInput({
      name: "  PhD in Germany  ",
      search: "?level=pg&country=DE&page=3",
    });

    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.input.name).toBe("PhD in Germany");
    expect(parsed.input.query.levels).toEqual(["pg"]);
    expect(parsed.input.query.studyCountries).toEqual(["DE"]);
    // Where the applicant had scrolled to is display state, not the filter.
    expect(parsed.input.query.page).toBe(1);
  });

  it("accepts a bare query string and the default filter", () => {
    const parsed = toSavedFilterInput({ name: "Everything", search: "" });

    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.input.query.q).toBe("");
    expect(parsed.input.query.page).toBe(1);
  });

  it("drops a value the contract cannot accept instead of the whole filter", () => {
    const parsed = toSavedFilterInput({
      name: "Engineering",
      search: "?level=bogus&effort=essay",
    });

    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.input.query.levels).toEqual([]);
    expect(parsed.input.query.effort).toEqual(["essay"]);
  });

  it("refuses a blank or missing name", () => {
    const blank = toSavedFilterInput({ name: "   ", search: "?level=pg" });
    expect(blank.ok).toBe(false);
    if (!blank.ok) expect(blank.message).toContain("name");

    const missing = toSavedFilterInput({ search: "?level=pg" });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.message).toContain("could not read");
  });

  it("refuses a draft that is not the shape the dialog sends", () => {
    expect(toSavedFilterInput(null).ok).toBe(false);
    expect(toSavedFilterInput({ name: "A", search: "?level=pg", extra: true }).ok).toBe(false);
  });
});
