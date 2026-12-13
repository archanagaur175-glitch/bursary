import { describe, expect, it } from "vitest";

import {
  applicationIdSchema,
  applicationSchema,
  applicationStagePatchSchema,
  saveApplicationInputSchema,
} from "./application.js";

describe("save application input", () => {
  it("starts a saved award in the saved stage", () => {
    const parsed = saveApplicationInputSchema.parse({ scholarshipSlug: "example-award" });

    expect(parsed).toEqual({ scholarshipSlug: "example-award", stage: "saved" });
  });

  it("accepts every documented stage", () => {
    for (const stage of [
      "saved",
      "preparing",
      "submitted",
      "interview",
      "offer",
      "rejected",
      "withdrawn",
    ] as const) {
      expect(
        saveApplicationInputSchema.safeParse({ scholarshipSlug: "award", stage }).success,
      ).toBe(true);
    }
  });

  it("refuses an unknown stage, a bad slug and an extra key", () => {
    expect(
      saveApplicationInputSchema.safeParse({ scholarshipSlug: "award", stage: "bookmarked" })
        .success,
    ).toBe(false);
    expect(saveApplicationInputSchema.safeParse({ scholarshipSlug: "Not A Slug" }).success).toBe(
      false,
    );
    expect(
      saveApplicationInputSchema.safeParse({ scholarshipSlug: "award", userId: "someone-else" })
        .success,
    ).toBe(false);
  });
});

describe("application stage patch", () => {
  it("requires exactly one known stage", () => {
    expect(applicationStagePatchSchema.parse({ stage: "interview" })).toEqual({
      stage: "interview",
    });
    expect(applicationStagePatchSchema.safeParse({}).success).toBe(false);
    expect(applicationStagePatchSchema.safeParse({ stage: "saved", priority: 3 }).success).toBe(
      false,
    );
  });
});

describe("stored application contract", () => {
  const row = {
    id: "6f1c2d34-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
    scholarshipId: "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
    scholarshipSlug: "example-award",
    scholarshipTitle: "Example Global Award",
    stage: "preparing",
    priority: 0,
    deadline: "2026-12-17",
    createdAt: "2026-12-12T17:00:00.000Z",
    updatedAt: "2026-12-12T17:00:00.000Z",
  };

  it("accepts a stated deadline and a silent one", () => {
    expect(applicationSchema.parse(row).deadline).toBe("2026-12-17");
    expect(applicationSchema.parse({ ...row, deadline: null }).deadline).toBeNull();
  });

  it("requires a uuid, a slug and real timestamps", () => {
    expect(applicationSchema.safeParse({ ...row, id: "not-a-uuid" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...row, scholarshipSlug: "" }).success).toBe(false);
    expect(applicationSchema.safeParse({ ...row, updatedAt: "now" }).success).toBe(false);
  });

  it("validates an id on its own before a query runs", () => {
    expect(applicationIdSchema.safeParse(row.id).success).toBe(true);
    expect(applicationIdSchema.safeParse("42").success).toBe(false);
  });
});
