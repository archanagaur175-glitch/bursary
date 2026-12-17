import { randomUUID } from "node:crypto";

import { and, asc, eq, gt, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { applications, createDatabase, requireDatabaseUrl, scholarships, user } from "@bursary/db";

import {
  createNote,
  createReminder,
  createTask,
  deleteNote,
  deleteReminder,
  deleteTask,
  loadTracker,
  setTaskDone,
} from "./tracker-query";
import { saveApplication } from "./query";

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
      sql`SELECT to_regclass('public.application_tasks') AS table_name`,
    )) as Array<{ table_name: string | null }>;
    return Boolean(result[0]?.table_name);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const firstUser = `test-tracker-${randomUUID()}`;
const otherUser = `test-tracker-${randomUUID()}`;

beforeAll(async () => {
  if (database && ready) {
    await database.db
      .insert(user)
      .values(
        [firstUser, otherUser].map((id) => ({
          id,
          name: "Tracker Test",
          email: `${id}@example.org`,
          emailVerified: true,
        })),
      )
      .onConflictDoNothing();
  }
});

afterAll(async () => {
  if (database && ready) {
    // Applications, tasks, notes and reminders cascade from the user.
    await database.db.delete(user).where(inArray(user.id, [firstUser, otherUser]));
  }
  await database?.close();
});

const db = () => {
  if (!database) throw new Error("no database");
  return database.db;
};

/** A live award whose stated deadline is still ahead, so reminders can be timed. */
async function datedAward() {
  const today = new Date().toISOString().slice(0, 10);
  const rows = await db()
    .select({ slug: scholarships.slug, deadline: scholarships.next_deadline })
    .from(scholarships)
    .where(
      and(
        isNull(scholarships.deleted_at),
        isNotNull(scholarships.next_deadline),
        gt(scholarships.next_deadline, today),
      ),
    )
    .orderBy(asc(scholarships.slug))
    .limit(1);

  const row = rows[0];
  if (!row) throw new Error("the catalogue has no live award with a future deadline");
  return row;
}

/** A live award that states no deadline, when the catalogue has one. */
async function silentAward() {
  const rows = await db()
    .select({ slug: scholarships.slug })
    .from(scholarships)
    .where(and(isNull(scholarships.deleted_at), isNull(scholarships.next_deadline)))
    .orderBy(asc(scholarships.slug))
    .limit(1);
  return rows[0] ?? null;
}

const silent = ready ? await silentAward() : null;

async function savedAward(userId: string) {
  const award = await datedAward();
  const result = await saveApplication(db(), userId, {
    scholarshipSlug: award.slug,
    stage: "saved",
  });
  if (!result) throw new Error("the award could not be saved");
  return { award, application: result.application };
}

// Each case makes several round-trips to a remote Neon database; the suite is
// given room so a slow link fails the assertion, not the 5 s default (D008).
describe.skipIf(!ready)("the tracker store", { timeout: 30_000 }, () => {
  it("adds checklist steps in order and lists them with the application", async () => {
    await db().delete(applications).where(eq(applications.user_id, firstUser));
    const { application } = await savedAward(firstUser);

    const first = await createTask(db(), firstUser, application.id, { label: "Ask a referee" });
    const second = await createTask(db(), firstUser, application.id, { label: "Draft statement" });
    expect(first?.position).toBe(0);
    expect(second?.position).toBe(1);

    const entries = await loadTracker(db(), firstUser);
    expect(entries).toHaveLength(1);
    expect(entries[0]?.tasks.map((task) => task.label)).toEqual([
      "Ask a referee",
      "Draft statement",
    ]);
    expect(entries[0]?.id).toBe(application.id);
  });

  it("ticks a step, removes it, and stores a note beside it", async () => {
    const { application } = await savedAward(firstUser);
    const task = await createTask(db(), firstUser, application.id, { label: "Upload transcript" });
    if (!task) throw new Error("task was not created");

    const done = await setTaskDone(db(), firstUser, application.id, task.id, true);
    expect(done?.done).toBe(true);

    const note = await createNote(db(), firstUser, application.id, {
      body: "Reference number 42.",
    });
    if (!note) throw new Error("note was not created");
    expect(note.body).toBe("Reference number 42.");

    const entries = await loadTracker(db(), firstUser);
    const entry = entries.find((row) => row.id === application.id);
    expect(entry?.tasks.find((row) => row.id === task.id)?.done).toBe(true);
    expect(entry?.notes.find((row) => row.id === note.id)?.body).toBe("Reference number 42.");

    expect(await deleteNote(db(), firstUser, application.id, note.id)).toBe(true);
    expect(await deleteTask(db(), firstUser, application.id, task.id)).toBe(true);
    expect(await deleteTask(db(), firstUser, application.id, task.id)).toBe(false);
  });

  it("derives a reminder from the saved deadline and never duplicates it", async () => {
    const { application } = await savedAward(firstUser);

    const first = await createReminder(
      db(),
      firstUser,
      application.id,
      { daysBefore: 7 },
      new Date("2026-01-01T00:00:00.000Z"),
    );
    expect(first).toMatchObject({ ok: true, created: true });
    if (!first || !first.ok) throw new Error("reminder was not created");

    const deadline = application.deadline;
    if (deadline === null) throw new Error("the fixture award states no deadline");
    const expected = new Date(Date.parse(`${deadline}T09:00:00Z`) - 7 * 86_400_000).toISOString();

    expect(first.reminder.sendAt).toBe(expected);
    expect(first.reminder.status).toBe("scheduled");
    expect(first.reminder.channel).toBe("email");

    const again = await createReminder(
      db(),
      firstUser,
      application.id,
      { daysBefore: 7 },
      new Date("2026-01-01T00:00:00.000Z"),
    );
    expect(again).toMatchObject({ ok: true, created: false });

    const entries = await loadTracker(db(), firstUser);
    const entry = entries.find((row) => row.id === application.id);
    expect(entry?.reminders).toHaveLength(1);

    expect(await deleteReminder(db(), firstUser, application.id, first.reminder.id)).toBe(true);
    expect(await deleteReminder(db(), firstUser, application.id, first.reminder.id)).toBe(false);
  });

  it("refuses a lead time that has already passed", async () => {
    const { application } = await savedAward(firstUser);

    const result = await createReminder(
      db(),
      firstUser,
      application.id,
      { daysBefore: 1 },
      new Date("2030-01-01T00:00:00.000Z"),
    );
    expect(result).toMatchObject({ ok: false, reason: "past" });
  });

  it.skipIf(silent === null)("refuses a reminder when the award states no deadline", async () => {
    if (!silent) return;
    const saved = await saveApplication(db(), firstUser, {
      scholarshipSlug: silent.slug,
      stage: "saved",
    });
    if (!saved) throw new Error("the award could not be saved");

    const result = await createReminder(db(), firstUser, saved.application.id, { daysBefore: 7 });
    expect(result).toMatchObject({ ok: false, reason: "no-deadline" });
  });

  it("keeps one account's checklist, notes and reminders out of another's reach", async () => {
    const { application } = await savedAward(firstUser);
    const task = await createTask(db(), firstUser, application.id, { label: "Book a test" });
    const note = await createNote(db(), firstUser, application.id, { body: "Private note." });
    const reminder = await createReminder(db(), firstUser, application.id, { daysBefore: 3 });
    if (!task || !note || !reminder?.ok) throw new Error("fixture rows were not created");

    expect(await createTask(db(), otherUser, application.id, { label: "Intruder" })).toBeNull();
    expect(await setTaskDone(db(), otherUser, application.id, task.id, true)).toBeNull();
    expect(await deleteTask(db(), otherUser, application.id, task.id)).toBe(false);
    expect(await createNote(db(), otherUser, application.id, { body: "Intruder" })).toBeNull();
    expect(await deleteNote(db(), otherUser, application.id, note.id)).toBe(false);
    expect(await deleteReminder(db(), otherUser, application.id, reminder.reminder.id)).toBe(false);

    const entries = await loadTracker(db(), otherUser);
    expect(entries).toHaveLength(0);

    const mine = await loadTracker(db(), firstUser);
    const entry = mine.find((row) => row.id === application.id);
    expect(entry?.tasks.find((row) => row.id === task.id)).toMatchObject({
      label: "Book a test",
      done: false,
    });
    expect(entry?.notes.some((row) => row.id === note.id)).toBe(true);
    expect(entry?.reminders.some((row) => row.id === reminder.reminder.id)).toBe(true);
  });

  it("reads a board with its children inside the latency budget", async () => {
    await savedAward(firstUser);
    await loadTracker(db(), firstUser);
    const runs = 3;
    const started = performance.now();
    for (let index = 0; index < runs; index += 1) {
      await loadTracker(db(), firstUser);
    }
    const average = (performance.now() - started) / runs;
    console.log(`tracker average ${average.toFixed(1)} ms over ${runs} runs`);
    expect(average).toBeLessThan(1500);
  }, 30_000);
});
