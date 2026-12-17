import { randomUUID } from "node:crypto";

import { and, desc, eq, gt, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { createDatabase, rateLimits, requireDatabaseUrl, scholarships, user } from "@bursary/db";
/**
 * The tracker's public boundary, proved rather than assumed.
 *
 * Every route is called as a signed-in stranger holding another account's ids.
 * A foreign id must answer exactly like an id that does not exist (404 with the
 * same body), a malformed child id is a 404 rather than a 400 that would hint
 * at a real row, and no session is a 401 before any work. The owner's own rows
 * are asserted to survive a stranger's attempts, and the calendar export is
 * shown to contain only the session account's rows.
 *
 * The session and the pool are mocked so the handlers run as the real request
 * path; every database statement is the shipped one against Neon.
 */
const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  pool: { current: null as unknown },
}));

vi.mock("@/src/auth/session", () => ({ getSession: mocks.getSession }));

vi.mock("@/src/db/server", () => ({ serverDatabase: () => mocks.pool.current }));

import {
  DELETE as deleteApplication,
  PATCH as patchApplication,
} from "@/app/api/applications/[id]/route";
import { DELETE as deleteNoteRoute } from "@/app/api/applications/[id]/notes/[noteId]/route";
import { POST as addNoteRoute } from "@/app/api/applications/[id]/notes/route";
import { DELETE as deleteReminderRoute } from "@/app/api/applications/[id]/reminders/[reminderId]/route";
import { POST as addReminderRoute } from "@/app/api/applications/[id]/reminders/route";
import {
  DELETE as deleteTaskRoute,
  PATCH as patchTaskRoute,
} from "@/app/api/applications/[id]/tasks/[taskId]/route";
import { POST as addTaskRoute } from "@/app/api/applications/[id]/tasks/route";
import {
  GET as listApplications,
  POST as saveApplicationRoute,
} from "@/app/api/applications/route";
import { GET as calendarRoute } from "@/app/tracker/calendar.ics/route";
import { saveApplication } from "@/src/applications/query";
import {
  createNote,
  createReminder,
  createTask,
  loadTracker,
} from "@/src/applications/tracker-query";

function openDatabase() {
  try {
    requireDatabaseUrl();
    return createDatabase();
  } catch {
    return null;
  }
}

async function hasSchema(): Promise<boolean> {
  if (!database) return false;
  try {
    const result = (await database.db.execute(
      sql`SELECT to_regclass('public.applications') AS table_name`,
    )) as Array<{ table_name: string | null }>;
    return Boolean(result[0]?.table_name);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const ownerId = `test-authz-${randomUUID()}`;
const strangerId = `test-authz-${randomUUID()}`;
const ownerEmail = `owner-${randomUUID()}@example.org`;
const strangerEmail = `stranger-${randomUUID()}@example.org`;

type Identity = "owner" | "stranger" | null;
let current: Identity = null;

beforeAll(async () => {
  mocks.pool.current = database?.db ?? null;
  if (database && ready) {
    await database.db
      .insert(user)
      .values([
        { id: ownerId, name: "Authz Owner", email: ownerEmail, emailVerified: true },
        { id: strangerId, name: "Authz Stranger", email: strangerEmail, emailVerified: true },
      ])
      .onConflictDoNothing();
  }
});

beforeEach(() => {
  mocks.getSession.mockReset();
  mocks.getSession.mockImplementation(async () => {
    if (current === null) return null;
    return {
      user: {
        id: current === "owner" ? ownerId : strangerId,
        email: current === "owner" ? ownerEmail : strangerEmail,
      },
    };
  });
});

afterAll(async () => {
  if (database && ready) {
    // Applications, tasks, notes and reminders cascade from the user.
    await database.db
      .delete(rateLimits)
      .where(and(eq(rateLimits.scope, "api"), inArray(rateLimits.bucket, [ownerId, strangerId])));
    await database.db.delete(user).where(inArray(user.id, [ownerId, strangerId]));
  }
  await database?.close();
});

function signIn(as: Identity): void {
  current = as;
}

const db = () => {
  if (!database) throw new Error("no database");
  return database.db;
};

/** The live award with the furthest stated deadline, so reminders can be timed. */
async function datedAward(): Promise<{ slug: string; title: string }> {
  const today = new Date().toISOString().slice(0, 10);
  const rows = await db()
    .select({ slug: scholarships.slug, title: scholarships.title })
    .from(scholarships)
    .where(
      and(
        isNull(scholarships.deleted_at),
        isNotNull(scholarships.next_deadline),
        gt(scholarships.next_deadline, today),
      ),
    )
    .orderBy(desc(scholarships.next_deadline), scholarships.slug)
    .limit(1);

  const row = rows[0];
  if (!row) throw new Error("the catalogue has no live award with a future deadline");
  return row;
}

const ORIGIN = "http://localhost:3000";

function jsonRequest(body?: unknown, origin: string | null = ORIGIN): Request {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (origin !== null) headers.origin = origin;
  if (body === undefined) return new Request(`${ORIGIN}/test`, { method: "POST", headers });
  return new Request(`${ORIGIN}/test`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

function params<T extends Record<string, string>>(values: T): { params: Promise<T> } {
  return { params: Promise.resolve(values) };
}

async function statusAndBody(response: Response): Promise<{ status: number; body: string }> {
  return { status: response.status, body: await response.text() };
}

describe.skipIf(!ready)("the tracker's authorization boundary", { timeout: 30_000 }, () => {
  it("answers 401 on every private route before reading a body", async () => {
    signIn(null);
    const id = randomUUID();

    const responses = [
      await listApplications(),
      await saveApplicationRoute(jsonRequest({ scholarshipSlug: "any-award" })),
      await patchApplication(jsonRequest({ stage: "preparing" }), params({ id })),
      await deleteApplication(jsonRequest(), params({ id })),
      await addTaskRoute(jsonRequest({ label: "Intruder" }), params({ id })),
      await patchTaskRoute(jsonRequest({ done: true }), params({ id, taskId: id })),
      await deleteTaskRoute(jsonRequest(), params({ id, taskId: id })),
      await addNoteRoute(jsonRequest({ body: "Intruder" }), params({ id })),
      await deleteNoteRoute(jsonRequest(), params({ id, noteId: id })),
      await addReminderRoute(jsonRequest({ daysBefore: 7 }), params({ id })),
      await deleteReminderRoute(jsonRequest(), params({ id, reminderId: id })),
      await calendarRoute(),
    ];

    for (const response of responses) expect(response.status).toBe(401);
    expect(mocks.getSession).toHaveBeenCalledTimes(responses.length);
  });

  it("refuses a mutation from another origin or with no origin at all", async () => {
    signIn("owner");
    const id = randomUUID();

    const foreignSave = await saveApplicationRoute(
      jsonRequest({ scholarshipSlug: "any-award" }, "https://evil.example"),
    );
    expect(foreignSave.status).toBe(403);

    const missingOrigin = await saveApplicationRoute(
      jsonRequest({ scholarshipSlug: "any-award" }, null),
    );
    expect(missingOrigin.status).toBe(403);

    const foreignChild = await addTaskRoute(
      jsonRequest({ label: "Intruder" }, "https://evil.example"),
      params({ id }),
    );
    expect(foreignChild.status).toBe(403);
  });

  it("refuses a JSON body larger than the limit before parsing it", async () => {
    signIn("owner");

    const oversized = await saveApplicationRoute(
      jsonRequest({ scholarshipSlug: "a".repeat(20_000) }),
    );
    expect(oversized.status).toBe(413);
  });

  it("answers 404, not 400, for a malformed application or child id", async () => {
    signIn("stranger");

    const app = await patchApplication(
      jsonRequest({ stage: "preparing" }),
      params({ id: "not-a-uuid" }),
    );
    expect(app.status).toBe(404);

    const child = await deleteTaskRoute(
      jsonRequest(),
      params({ id: randomUUID(), taskId: "nope" }),
    );
    expect(child.status).toBe(404);
  });

  it("re-parses every body instead of trusting the browser", async () => {
    signIn("owner");

    const badStage = await patchApplication(
      jsonRequest({ stage: "daydreaming" }),
      params({ id: randomUUID() }),
    );
    expect(badStage.status).toBe(400);

    const badTask = await addTaskRoute(jsonRequest({ label: "  " }), params({ id: randomUUID() }));
    expect(badTask.status).toBe(400);

    const badReminder = await addReminderRoute(
      jsonRequest({ daysBefore: 5 }),
      params({ id: randomUUID() }),
    );
    expect(badReminder.status).toBe(400);
  });

  it("lists only the session account's applications", async () => {
    const award = await datedAward();
    const saved = await saveApplication(db(), ownerId, {
      scholarshipSlug: award.slug,
      stage: "saved",
    });
    if (!saved) throw new Error("the award could not be saved");

    signIn("owner");
    const mine = await listApplications();
    expect(mine.status).toBe(200);
    const mineBody = (await mine.json()) as { applications: Array<{ id: string }> };
    expect(mineBody.applications.map((row) => row.id)).toContain(saved.application.id);

    signIn("stranger");
    const theirs = await listApplications();
    expect(theirs.status).toBe(200);
    const theirsBody = (await theirs.json()) as { applications: Array<{ id: string }> };
    expect(theirsBody.applications).toEqual([]);
  });

  it("answers a foreign id exactly like a missing one on every route", async () => {
    const award = await datedAward();
    const saved = await saveApplication(db(), ownerId, {
      scholarshipSlug: award.slug,
      stage: "saved",
    });
    if (!saved) throw new Error("the award could not be saved");
    const ownedApp = saved.application.id;

    const task = await createTask(db(), ownerId, ownedApp, { label: "Owner's step" });
    const note = await createNote(db(), ownerId, ownedApp, { body: "Owner's note." });
    const reminder = await createReminder(db(), ownerId, ownedApp, { daysBefore: 7 });
    if (!task || !note || !reminder?.ok) throw new Error("owner fixtures were not created");

    const missing = randomUUID();
    signIn("stranger");

    // The application row itself: foreign and missing are indistinguishable.
    const foreignPatch = await statusAndBody(
      await patchApplication(jsonRequest({ stage: "offer" }), params({ id: ownedApp })),
    );
    const missingPatch = await statusAndBody(
      await patchApplication(jsonRequest({ stage: "offer" }), params({ id: missing })),
    );
    expect(foreignPatch).toEqual({ status: 404, body: missingPatch.body });
    expect(missingPatch.status).toBe(404);

    const foreignDelete = await statusAndBody(
      await deleteApplication(jsonRequest(), params({ id: ownedApp })),
    );
    const missingDelete = await statusAndBody(
      await deleteApplication(jsonRequest(), params({ id: missing })),
    );
    expect(foreignDelete).toEqual({ status: 404, body: missingDelete.body });

    const foreignTaskAdd = await statusAndBody(
      await addTaskRoute(jsonRequest({ label: "Intruder" }), params({ id: ownedApp })),
    );
    const missingTaskAdd = await statusAndBody(
      await addTaskRoute(jsonRequest({ label: "Intruder" }), params({ id: missing })),
    );
    expect(foreignTaskAdd).toEqual({ status: 404, body: missingTaskAdd.body });

    // A foreign child under a foreign application, and a missing child under the
    // same foreign application, answer the same 404.
    const foreignTaskPatch = await statusAndBody(
      await patchTaskRoute(jsonRequest({ done: true }), params({ id: ownedApp, taskId: task.id })),
    );
    const missingTaskPatch = await statusAndBody(
      await patchTaskRoute(jsonRequest({ done: true }), params({ id: ownedApp, taskId: missing })),
    );
    expect(foreignTaskPatch).toEqual({ status: 404, body: missingTaskPatch.body });

    for (const response of [
      await addNoteRoute(jsonRequest({ body: "Intruder" }), params({ id: ownedApp })),
      await addReminderRoute(jsonRequest({ daysBefore: 3 }), params({ id: ownedApp })),
      await deleteNoteRoute(jsonRequest(), params({ id: ownedApp, noteId: note.id })),
      await deleteReminderRoute(
        jsonRequest(),
        params({ id: ownedApp, reminderId: reminder.reminder.id }),
      ),
    ]) {
      expect(response.status).toBe(404);
    }

    // None of the attempts changed or removed the owner's rows.
    const entries = await loadTracker(db(), ownerId);
    const entry = entries.find((row) => row.id === ownedApp);
    expect(entry?.stage).toBe("saved");
    expect(entry?.tasks.find((row) => row.id === task.id)?.done).toBe(false);
    expect(entry?.notes.some((row) => row.id === note.id)).toBe(true);
    expect(entry?.reminders.some((row) => row.id === reminder.reminder.id)).toBe(true);
  });

  it("lets the owner use every route on their own rows", async () => {
    signIn("owner");

    const award = await datedAward();
    const saved = await saveApplication(db(), ownerId, {
      scholarshipSlug: award.slug,
      stage: "saved",
    });
    if (!saved) throw new Error("the award could not be saved");
    const ownedApp = saved.application.id;

    const moved = await patchApplication(
      jsonRequest({ stage: "preparing" }),
      params({ id: ownedApp }),
    );
    expect(moved.status).toBe(200);

    const taskResponse = await addTaskRoute(
      jsonRequest({ label: "Send transcript" }),
      params({ id: ownedApp }),
    );
    expect(taskResponse.status).toBe(201);
    const task = (await taskResponse.json()) as { task: { id: string } };

    const ticked = await patchTaskRoute(
      jsonRequest({ done: true }),
      params({ id: ownedApp, taskId: task.task.id }),
    );
    expect(ticked.status).toBe(200);

    const noteResponse = await addNoteRoute(
      jsonRequest({ body: "Reference 42." }),
      params({ id: ownedApp }),
    );
    expect(noteResponse.status).toBe(201);
    const note = (await noteResponse.json()) as { note: { id: string } };

    const reminderResponse = await addReminderRoute(
      jsonRequest({ daysBefore: 7 }),
      params({ id: ownedApp }),
    );
    // 201 when the lead time is new, 200 when the same reminder already exists.
    expect([200, 201]).toContain(reminderResponse.status);
    const reminder = (await reminderResponse.json()) as { reminder: { id: string } };

    expect(
      (await deleteTaskRoute(jsonRequest(), params({ id: ownedApp, taskId: task.task.id }))).status,
    ).toBe(204);
    expect(
      (await deleteNoteRoute(jsonRequest(), params({ id: ownedApp, noteId: note.note.id }))).status,
    ).toBe(204);
    expect(
      (
        await deleteReminderRoute(
          jsonRequest(),
          params({ id: ownedApp, reminderId: reminder.reminder.id }),
        )
      ).status,
    ).toBe(204);
  });

  it("exports only the session account's stated deadlines", async () => {
    const award = await datedAward();
    const saved = await saveApplication(db(), ownerId, {
      scholarshipSlug: award.slug,
      stage: "saved",
    });
    if (!saved) throw new Error("the award could not be saved");

    signIn("owner");
    const mine = await calendarRoute();
    expect(mine.status).toBe(200);
    expect(mine.headers.get("content-type")).toContain("text/calendar");
    const myCalendar = await mine.text();
    expect(myCalendar).toContain("BEGIN:VEVENT");
    expect(myCalendar).toContain(`UID:${saved.application.id}@bursary`);

    signIn("stranger");
    const theirs = await calendarRoute();
    expect(theirs.status).toBe(200);
    const theirCalendar = await theirs.text();
    expect(theirCalendar).toContain("BEGIN:VCALENDAR");
    expect(theirCalendar).not.toContain("BEGIN:VEVENT");
    expect(theirCalendar).not.toContain(saved.application.id);

    // A stranger cannot remove the owner's row either.
    const removed = await deleteApplication(jsonRequest(), params({ id: saved.application.id }));
    expect(removed.status).toBe(404);
    const stillThere = await loadTracker(db(), ownerId);
    expect(stillThere.some((row) => row.id === saved.application.id)).toBe(true);

    // The owner can.
    signIn("owner");
    const ownRemove = await deleteApplication(jsonRequest(), params({ id: saved.application.id }));
    expect(ownRemove.status).toBe(204);
    expect((await loadTracker(db(), ownerId)).some((row) => row.id === saved.application.id)).toBe(
      false,
    );
  });
});
