import { describe, expect, it } from "vitest";

import { addMonths, cycleLabel, projectDeadline, rolloverRecord } from "./status.js";

const base = {
  status: "active" as const,
  next_deadline: "2027-01-15",
  recurrence: "annual" as const,
  source_url: "https://example.org/scholarships/global",
};

describe("date projection", () => {
  it("adds months and clamps to the last day", () => {
    expect(addMonths("2027-01-15", 12)).toBe("2028-01-15");
    expect(addMonths("2026-08-31", 6)).toBe("2027-02-28");
    expect(addMonths("2027-08-31", 6)).toBe("2028-02-29");
  });

  it("projects the next annual cycle", () => {
    expect(projectDeadline("2026-01-15", "annual", "2026-12-08")).toBe("2027-01-15");
  });

  it("skips stale cycles until the deadline is in the future", () => {
    expect(projectDeadline("2024-01-15", "annual", "2026-12-08")).toBe("2027-01-15");
    expect(projectDeadline("2026-01-10", "biannual", "2026-08-01")).toBe("2027-01-10");
  });

  it("has no projection for rolling, one-time or unknown recurrence", () => {
    expect(projectDeadline("2026-01-15", "rolling", "2026-12-08")).toBeNull();
    expect(projectDeadline("2026-01-15", "one_time", "2026-12-08")).toBeNull();
    expect(projectDeadline("2026-01-15", "unknown", "2026-12-08")).toBeNull();
    expect(projectDeadline(null, "annual", "2026-12-08")).toBeNull();
  });

  it("rejects an invalid ISO date", () => {
    expect(() => projectDeadline("2026-01-15", "annual", "tomorrow")).toThrow(/ISO date/);
    expect(() => addMonths("15/01/2027", 12)).toThrow(/ISO date/);
  });
});

describe("cycle labels", () => {
  it("names annual and half-year cycles", () => {
    expect(cycleLabel("2027-01-15", "annual")).toBe("annual 2027");
    expect(cycleLabel("2027-03-01", "biannual")).toBe("biannual 2027 H1");
    expect(cycleLabel("2027-09-01", "biannual")).toBe("biannual 2027 H2");
    expect(cycleLabel("2027-01-15", "one_time")).toBe("one-time 2027-01-15");
    expect(cycleLabel("2027-01-15", "unknown")).toBe("cycle 2027-01-15");
    expect(cycleLabel(null, "rolling")).toBe("rolling");
  });
});

describe("status machine", () => {
  it("leaves an open deadline alone", () => {
    const outcome = rolloverRecord({ ...base, next_deadline: "2027-01-15" }, "2026-12-08");

    expect(outcome.changed).toBe(false);
    expect(outcome.status).toBe("active");
    expect(outcome.cycles).toEqual([]);
  });

  it("treats the deadline day as still open", () => {
    const outcome = rolloverRecord({ ...base, next_deadline: "2026-12-08" }, "2026-12-08");

    expect(outcome.changed).toBe(false);
    expect(outcome.status).toBe("active");
  });

  it("reopens a record whose stated deadline is in the future", () => {
    const outcome = rolloverRecord({ ...base, status: "closed" }, "2026-12-08");

    expect(outcome.changed).toBe(true);
    expect(outcome.status).toBe("active");
    expect(outcome.reason).toMatch(/future/);
  });

  it("closes a passed deadline and projects the next annual cycle", () => {
    const outcome = rolloverRecord(
      { ...base, next_deadline: "2026-01-15", recurrence: "annual" },
      "2026-12-08",
    );

    expect(outcome.status).toBe("expected");
    expect(outcome.reason).toContain("2027-01-15");
    expect(outcome.cycles).toEqual([
      {
        cycle_label: "annual 2026",
        opens_at: null,
        deadline_at: "2026-01-15",
        status: "closed",
        projected: false,
        source_url: base.source_url,
      },
      {
        cycle_label: "annual 2027",
        opens_at: null,
        deadline_at: "2027-01-15",
        status: "expected",
        projected: true,
        source_url: base.source_url,
      },
    ]);
  });

  it("closes a one-time or unknown recurrence without a projection", () => {
    for (const recurrence of ["one_time", "unknown"] as const) {
      const outcome = rolloverRecord(
        { ...base, next_deadline: "2026-01-15", recurrence },
        "2026-12-08",
      );

      expect(outcome.status).toBe("closed");
      expect(outcome.cycles).toHaveLength(1);
      expect(outcome.cycles[0]?.projected).toBe(false);
    }
  });

  it("marks a rolling award without a deadline as rolling", () => {
    const outcome = rolloverRecord(
      { ...base, next_deadline: null, recurrence: "rolling", status: "active" },
      "2026-12-08",
    );

    expect(outcome.status).toBe("rolling");
    expect(outcome.changed).toBe(true);
    expect(outcome.cycles).toEqual([]);
  });

  it("leaves a record with no stated deadline untouched", () => {
    const outcome = rolloverRecord(
      { ...base, next_deadline: null, recurrence: "annual" },
      "2026-12-08",
    );

    expect(outcome.changed).toBe(false);
    expect(outcome.status).toBe("active");
  });

  it("never touches an unverified record", () => {
    const outcome = rolloverRecord({ ...base, status: "unverified" }, "2026-12-08");

    expect(outcome.changed).toBe(false);
    expect(outcome.status).toBe("unverified");
    expect(outcome.cycles).toEqual([]);
  });

  it("rejects an invalid today", () => {
    expect(() => rolloverRecord(base, "2026-13-01")).toThrow(/ISO date/);
  });
});
