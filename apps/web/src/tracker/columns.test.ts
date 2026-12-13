import { describe, expect, it } from "vitest";

import { APPLICATION_STAGES, type TrackerEntry } from "@bursary/schema";

import { groupByStage, isFinalStage, shiftStage } from "./columns";

function entry(overrides: Partial<TrackerEntry>): TrackerEntry {
  return {
    id: "6f1c2d34-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
    scholarshipId: "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
    scholarshipSlug: "example-award",
    scholarshipTitle: "Example Global Award",
    stage: "saved",
    priority: 0,
    deadline: "2026-12-17",
    createdAt: "2026-12-13T09:00:00.000Z",
    updatedAt: "2026-12-13T09:00:00.000Z",
    tasks: [],
    notes: [],
    reminders: [],
    ...overrides,
  };
}

describe("stage columns", () => {
  it("renders one column per stage in pipeline order", () => {
    const columns = groupByStage([]);

    expect(columns.map((column) => column.stage)).toEqual([...APPLICATION_STAGES]);
    expect(columns.every((column) => column.entries.length === 0)).toBe(true);
  });

  it("puts each entry in its own stage", () => {
    const columns = groupByStage([
      entry({ id: "a", scholarshipSlug: "award-a", stage: "saved" }),
      entry({ id: "b", scholarshipSlug: "award-b", stage: "interview" }),
    ]);

    const saved = columns.find((column) => column.stage === "saved");
    const interview = columns.find((column) => column.stage === "interview");

    expect(saved?.entries.map((row) => row.id)).toEqual(["a"]);
    expect(interview?.entries.map((row) => row.id)).toEqual(["b"]);
  });

  it("orders a column by nearest deadline, then title, with a silent deadline last", () => {
    const columns = groupByStage([
      entry({ id: "silent", scholarshipSlug: "silent", scholarshipTitle: "Zeta", deadline: null }),
      entry({
        id: "late",
        scholarshipSlug: "late",
        scholarshipTitle: "Beta",
        deadline: "2027-03-01",
      }),
      entry({
        id: "soon",
        scholarshipSlug: "soon",
        scholarshipTitle: "Alpha",
        deadline: "2026-12-20",
      }),
      entry({
        id: "tie-b",
        scholarshipSlug: "tie-b",
        scholarshipTitle: "Alpha",
        deadline: "2026-12-20",
      }),
    ]);

    expect(columns[0]?.entries.map((row) => row.id)).toEqual(["soon", "tie-b", "late", "silent"]);
  });
});

describe("keyboard stage moves", () => {
  it("moves one column at a time across the whole pipeline", () => {
    expect(shiftStage("saved", 1)).toBe("preparing");
    expect(shiftStage("preparing", -1)).toBe("saved");
    expect(shiftStage("withdrawn", -1)).toBe("rejected");
  });

  it("clamps at both ends rather than wrapping into the wrong column", () => {
    expect(shiftStage("saved", -1)).toBe("saved");
    expect(shiftStage("withdrawn", 1)).toBe("withdrawn");
    expect(isFinalStage("saved", -1)).toBe(true);
    expect(isFinalStage("saved", 1)).toBe(false);
    expect(isFinalStage("withdrawn", 1)).toBe(true);
  });
});
