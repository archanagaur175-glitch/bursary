import { describe, expect, it } from "vitest";

import {
  applicationNoteSchema,
  applicationTaskSchema,
  noteInputSchema,
  reminderInputSchema,
  reminderSchema,
  taskInputSchema,
  taskPatchSchema,
  trackerEntrySchema,
} from "./tracker.js";

const id = "6f1c2d34-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
const applicationId = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";

const task = {
  id,
  applicationId,
  label: "Ask a referee for a letter",
  done: false,
  dueAt: null,
  position: 0,
  createdAt: "2026-12-13T09:00:00.000Z",
};

const note = {
  id,
  applicationId,
  body: "The provider asks for a 500-word statement.",
  createdAt: "2026-12-13T09:00:00.000Z",
  updatedAt: "2026-12-13T09:00:00.000Z",
};

const reminder = {
  id,
  applicationId,
  channel: "email",
  status: "scheduled",
  sendAt: "2026-12-10T09:00:00.000Z",
  sentAt: null,
  createdAt: "2026-12-13T09:00:00.000Z",
};

const application = {
  id: applicationId,
  scholarshipId: id,
  scholarshipSlug: "example-award",
  scholarshipTitle: "Example Global Award",
  stage: "saved",
  priority: 0,
  deadline: "2026-12-17",
  createdAt: "2026-12-13T09:00:00.000Z",
  updatedAt: "2026-12-13T09:00:00.000Z",
};

describe("checklist contract", () => {
  it("accepts a task without a due date and rejects a blank label", () => {
    expect(applicationTaskSchema.parse(task).done).toBe(false);
    expect(taskInputSchema.parse({ label: "  Draft the statement  " })).toEqual({
      label: "Draft the statement",
    });
    expect(taskInputSchema.safeParse({ label: "   " }).success).toBe(false);
    expect(taskInputSchema.safeParse({ label: "x", done: true }).success).toBe(false);
  });

  it("patches only the done flag, and only as a boolean", () => {
    expect(taskPatchSchema.parse({ done: true })).toEqual({ done: true });
    expect(taskPatchSchema.safeParse({ done: "yes" }).success).toBe(false);
    expect(taskPatchSchema.safeParse({}).success).toBe(false);
  });

  it("keeps a due date as a real calendar day or null", () => {
    expect(applicationTaskSchema.parse({ ...task, dueAt: "2026-12-17" }).dueAt).toBe("2026-12-17");
    expect(applicationTaskSchema.safeParse({ ...task, dueAt: "2026-02-30" }).success).toBe(false);
  });
});

describe("note contract", () => {
  it("stores a non-empty body and refuses an empty one", () => {
    expect(applicationNoteSchema.parse(note).body).toContain("500-word");
    expect(noteInputSchema.safeParse({ body: "  " }).success).toBe(false);
    expect(noteInputSchema.parse({ body: " Keep the reference number " })).toEqual({
      body: "Keep the reference number",
    });
  });
});

describe("reminder contract", () => {
  it("accepts only the three offered lead times", () => {
    for (const daysBefore of [7, 3, 1] as const) {
      expect(reminderInputSchema.parse({ daysBefore }).daysBefore).toBe(daysBefore);
    }
    expect(reminderInputSchema.safeParse({ daysBefore: 5 }).success).toBe(false);
    expect(reminderInputSchema.safeParse({ daysBefore: "7" }).success).toBe(false);
    expect(reminderInputSchema.safeParse({ sendAt: "2026-12-10T09:00:00.000Z" }).success).toBe(
      false,
    );
  });

  it("carries a stored instant, a channel and a status", () => {
    expect(reminderSchema.parse(reminder).status).toBe("scheduled");
    expect(reminderSchema.safeParse({ ...reminder, channel: "sms" }).success).toBe(false);
    expect(reminderSchema.safeParse({ ...reminder, sendAt: "soon" }).success).toBe(false);
  });
});

describe("tracker entry", () => {
  it("is an application with all three child lists", () => {
    const entry = trackerEntrySchema.parse({
      ...application,
      tasks: [task],
      notes: [note],
      reminders: [reminder],
    });

    expect(entry.tasks).toHaveLength(1);
    expect(entry.notes).toHaveLength(1);
    expect(entry.reminders).toHaveLength(1);
  });

  it("requires the lists rather than defaulting them to empty", () => {
    expect(trackerEntrySchema.safeParse(application).success).toBe(false);
  });
});
