import { describe, expect, it } from "vitest";

import { extractDeadline, splitDeadlineSentences, statusFor } from "./deadline.js";

const fetchedAt = "2026-12-20";

describe("generic deadline extraction", () => {
  it("keeps times and dotted abbreviations inside one sentence", () => {
    expect(splitDeadlineSentences("Applications close at 5 p.m. on 15 January 2027.")).toHaveLength(
      1,
    );
    expect(splitDeadlineSentences("The deadline is Jan. 15, 2027 for U.S. citizens.")).toHaveLength(
      1,
    );

    expect(extractDeadline("Applications close at 5 p.m. on 15 January 2027.").deadline).toBe(
      "2027-01-15",
    );
    expect(extractDeadline("The deadline is Jan. 15, 2027 for U.S. citizens.").deadline).toBe(
      "2027-01-15",
    );
  });

  it("resolves several dates only with a strong cue pointing at one", () => {
    const claim = extractDeadline(
      "Applications for the Spring round are due March 1, 2027 and the final deadline is June 1, 2027.",
    );

    expect(claim.deadline).toBe("2027-06-01");
    expect(claim.dates).toEqual(["2027-03-01", "2027-06-01"]);
  });

  it("leaves an alternative-deadline sentence null while keeping its dates", () => {
    const claim = extractDeadline("The deadline is January 15, 2027 or March 1, 2027.");

    expect(claim.deadline).toBeNull();
    expect(claim.dates).toEqual(["2027-01-15", "2027-03-01"]);
    expect(statusFor(claim, fetchedAt)).toBe("active");
  });

  it("honours dayFirst false and the default day-first numeric reading", () => {
    expect(extractDeadline("Deadline: 03/04/2027.").deadline).toBe("2027-04-03");
    expect(extractDeadline("Deadline: 03/04/2027.", { dayFirst: false }).deadline).toBe(
      "2027-03-04",
    );
  });

  it("derives status from stated dates and passed wording", () => {
    const future = extractDeadline("The deadline is 1 April 2027.");
    expect(statusFor(future, fetchedAt)).toBe("active");

    const past = extractDeadline("The deadline was 1 April 2026.");
    expect(statusFor(past, fetchedAt)).toBe("closed");

    const passed = extractDeadline("The deadline has now passed.");
    expect(passed).toMatchObject({ deadline: null, explicitPassed: true });
    expect(statusFor(passed, fetchedAt)).toBe("closed");

    const mixed = extractDeadline(
      "The deadline has now passed for School A. The closing date for School B is 11 January 2027.",
    );
    expect(mixed.deadline).toBe("2027-01-11");
    expect(statusFor(mixed, fetchedAt)).toBe("active");
  });
});
