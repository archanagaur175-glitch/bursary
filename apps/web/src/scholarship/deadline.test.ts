import { describe, expect, it } from "vitest";

import { daysUntil, deadlineUrgency } from "./deadline";

const TODAY = "2026-12-10";

describe("deadline urgency", () => {
  it("counts whole UTC days between two dates", () => {
    expect(daysUntil("2026-12-17", TODAY)).toBe(7);
    expect(daysUntil("2026-12-09", TODAY)).toBe(-1);
    expect(daysUntil("2028-02-29", TODAY)).toBeGreaterThan(0);
  });

  it("says nothing when the deadline or today is absent or invalid", () => {
    expect(daysUntil(null, TODAY)).toBeNull();
    expect(deadlineUrgency(null, TODAY)).toBeNull();
    expect(deadlineUrgency("2027-02-30", TODAY)).toBeNull();
    expect(deadlineUrgency("2027-02-28", "not-a-date")).toBeNull();
  });

  it("marks a passed deadline as a danger", () => {
    expect(deadlineUrgency("2026-12-09", TODAY)).toMatchObject({
      label: "Deadline passed",
      tone: "danger",
      days: -1,
    });
  });

  it("marks today and the final week as urgent", () => {
    expect(deadlineUrgency("2026-12-10", TODAY)).toMatchObject({
      label: "Closes today",
      tone: "danger",
    });
    expect(deadlineUrgency("2026-12-11", TODAY)).toMatchObject({
      label: "Closes in 1 day",
      tone: "warn",
    });
    expect(deadlineUrgency("2026-12-17", TODAY)).toMatchObject({
      label: "Closes in 7 days",
      tone: "warn",
    });
  });

  it("keeps the rest of the month neutral and names a distant date", () => {
    expect(deadlineUrgency("2026-12-18", TODAY)).toMatchObject({
      label: "Closes in 8 days",
      tone: "neutral",
    });
    expect(deadlineUrgency("2027-01-15", TODAY)).toMatchObject({
      label: "Closes 15 Jan 2027",
      tone: "neutral",
    });
  });
});
