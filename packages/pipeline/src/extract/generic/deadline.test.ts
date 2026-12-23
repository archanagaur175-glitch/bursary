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

  it("refuses a date far from its only deadline cue while keeping the stated date", () => {
    const flight = extractDeadline(
      `Deadline ${"navigation link text ".repeat(10)}on February 12, 2009.`,
    );
    expect(flight.deadline).toBeNull();
    expect(flight.dates).toEqual(["2009-02-12"]);
    expect(statusFor(flight, fetchedAt)).toBe("closed");

    const wtc = extractDeadline(
      `Deadline ${"navigation link text ".repeat(10)}on September 11, 2001.`,
    );
    expect(wtc.deadline).toBeNull();
    expect(wtc.dates).toEqual(["2001-09-11"]);
    expect(statusFor(wtc, fetchedAt)).toBe("closed");
  });

  it("accepts a date near a deadline cue in a long sentence", () => {
    const claim = extractDeadline(
      "The scholarship provides funding to students across many disciplines, colleges and universities, and the application deadline is March 1, 2027.",
    );
    expect(claim.deadline).toBe("2027-03-01");
  });

  it("ignores an eligibility qualification no-later-than date that is not a deadline", () => {
    const lafayette = extractDeadline(
      "Eligibility Requirements Applicants must hold a bachelor's degree from a U.S. institution no later than June 30, 2027, and be within two years of their date of graduation at the time of application, have a GPA of at least 3.5 and be a U.S. citizen or permanent resident.",
    );
    expect(lafayette.deadline).toBeNull();
    expect(lafayette.dates).toEqual([]);
    expect(statusFor(lafayette, fetchedAt)).toBe("active");

    const submission = extractDeadline(
      "Applicants must hold a bachelor's degree and submit all materials no later than June 30, 2027.",
    );
    expect(submission.deadline).toBe("2027-06-30");
  });

  it("ignores a distant eligible-to-apply clause after an eligibility no-later-than date", () => {
    const live = extractDeadline(
      "Eligibility Requirements Applicants for the 2027–2028 cohort must: be under the age of 27 (as of July 1, 2027) have a bachelor’s degree from a U.S. institution no later than June 30, 2027, and be within two years of their date of graduation at the time of application have a GPA of no less than 3.7 at the time of application Regardless of your citizenship, if you hold a bachelor’s degree from a U.S. institution completed between January 2024 and June 2027, you are eligible to apply.",
    );
    expect(live.deadline).toBeNull();
    expect(live.dates).toEqual([]);
    expect(statusFor(live, fetchedAt)).toBe("active");
  });

  it("ignores a distant navigation Close cue and resolves the real deadline", () => {
    const claim = extractDeadline(
      `Close Search ${"navigation link text ".repeat(10)} The deadline is March 1, 2027.`,
    );
    expect(claim.deadline).toBe("2027-03-01");
  });

  it("ignores a bare close that is not followed by on, by or at", () => {
    const claim = extractDeadline("They will close the form on June 1, 2027.");
    expect(claim.deadline).toBeNull();
    expect(claim.dates).toEqual([]);
  });
});
