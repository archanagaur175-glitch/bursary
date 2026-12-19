import { describe, expect, it } from "vitest";

import { normalizeDate } from "./dates.js";

describe("date normaliser", () => {
  it("reads ISO dates", () => {
    expect(normalizeDate("2027-01-15")).toBe("2027-01-15");
    expect(normalizeDate("2027-1-5")).toBe("2027-01-05");
  });

  it("reads written month names", () => {
    expect(normalizeDate("15 January 2027")).toBe("2027-01-15");
    expect(normalizeDate("15th Jan 2027")).toBe("2027-01-15");
    expect(normalizeDate("15th of Jan, 2027")).toBe("2027-01-15");
    expect(normalizeDate("Sept. 1st 2027")).toBe("2027-09-01");
    expect(normalizeDate("January 15, 2027")).toBe("2027-01-15");
  });

  it("ignores a leading weekday", () => {
    expect(normalizeDate("Monday, 15 January 2027")).toBe("2027-01-15");
  });

  it("reads numeric dates, day-first when ambiguous", () => {
    expect(normalizeDate("15/01/2027")).toBe("2027-01-15");
    expect(normalizeDate("01/15/2027")).toBe("2027-01-15");
    expect(normalizeDate("03/04/2027")).toBe("2027-04-03");
    expect(normalizeDate("03/04/2027", { dayFirst: false })).toBe("2027-03-04");
    expect(normalizeDate("2027/01/15")).toBe("2027-01-15");
  });

  it("rejects impossible or out-of-range dates", () => {
    expect(normalizeDate("30 February 2027")).toBeNull();
    expect(normalizeDate("2027-02-30")).toBeNull();
    expect(normalizeDate("15 January 1899")).toBeNull();
    expect(normalizeDate("15 January 2027 at 17:00")).toBeNull();
  });

  it("returns null for empty or unparseable input", () => {
    expect(normalizeDate("")).toBeNull();
    expect(normalizeDate(null)).toBeNull();
    expect(normalizeDate("applications close soon")).toBeNull();
  });
});
