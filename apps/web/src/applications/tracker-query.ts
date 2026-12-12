/**
 * The board's reads and writes.
 *
 * Everything hangs off one owned application: a task, note or reminder is only
 * reachable after the application row is confirmed to belong to the signed-in
 * user, so a child id from another account behaves like a missing one. Rows are
 * parsed by the shared contracts on the way out, so a column that drifts from
 * the wire shape fails here instead of reaching a render.
 */
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

import { applicationNotes, applications, applicationTasks, reminders } from "@bursary/db";
import {
  applicationNoteSchema,
  applicationTaskSchema,
  noteInputSchema,
  reminderInputSchema,
  reminderSchema,
  taskInputSchema,
  trackerEntrySchema,
  type ApplicationNote,
  type ApplicationTask,
  type NoteInput,
  type Reminder,
  type ReminderInput,
  type TaskInput,
  type TrackerEntry,
} from "@bursary/schema";

import type { ServerDatabase } from "../db/server";

import { loadApplications } from "./query";
import { reminderSendAt } from "./reminder-time";

interface OwnedApplication {
  readonly id: string;
  readonly scholarshipId: string;
  readonly deadline: string | null;
}

async function ownedApplication(
  db: ServerDatabase,
  userId: string,
  applicationId: string,
): Promise<OwnedApplication | null> {
  const rows = await db
    .select({
      id: applications.id,
      scholarshipId: applications.scholarship_id,
      deadline: applications.deadline,
    })
    .from(applications)
    .where(and(eq(applications.id, applicationId), eq(applications.user_id, userId)))
    .limit(1);

  return rows[0] ?? null;
}

const taskSelection = {
  id: applicationTasks.id,
  applicationId: applicationTasks.application_id,
  label: applicationTasks.label,
  done: applicationTasks.done,
  dueAt: applicationTasks.due_at,
  position: applicationTasks.position,
  createdAt: applicationTasks.created_at,
};

interface SelectedTask {
  readonly id: string;
  readonly applicationId: string;
  readonly label: string;
  readonly done: boolean;
  readonly dueAt: string | null;
  readonly position: number;
  readonly createdAt: Date;
}

function toTask(row: SelectedTask): ApplicationTask {
  return applicationTaskSchema.parse({ ...row, createdAt: row.createdAt.toISOString() });
}

const noteSelection = {
  id: applicationNotes.id,
  applicationId: applicationNotes.application_id,
  body: applicationNotes.body,
  createdAt: applicationNotes.created_at,
  updatedAt: applicationNotes.updated_at,
};

interface SelectedNote {
  readonly id: string;
  readonly applicationId: string;
  readonly body: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

function toNote(row: SelectedNote): ApplicationNote {
  return applicationNoteSchema.parse({
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

const reminderSelection = {
  id: reminders.id,
  applicationId: reminders.application_id,
  channel: reminders.channel,
  status: reminders.status,
  sendAt: reminders.send_at,
  sentAt: reminders.sent_at,
  createdAt: reminders.created_at,
};

interface SelectedReminder {
  readonly id: string;
  /** Nullable in the schema: a reminder may hang off a scholarship instead. */
  readonly applicationId: string | null;
  readonly channel: Reminder["channel"];
  readonly status: Reminder["status"];
  readonly sendAt: Date;
  readonly sentAt: Date | null;
  readonly createdAt: Date;
}

function toReminder(row: SelectedReminder): Reminder {
  if (row.applicationId === null) throw new Error("reminder is not attached to an application");
  return reminderSchema.parse({
    ...row,
    applicationId: row.applicationId,
    sendAt: row.sendAt.toISOString(),
    sentAt: row.sentAt ? row.sentAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  });
}

/** Every owned application with its checklist, notes and reminders. */
export async function loadTracker(db: ServerDatabase, userId: string): Promise<TrackerEntry[]> {
  const owned = await loadApplications(db, userId);
  if (owned.length === 0) return [];

  const ids = owned.map((application) => application.id);

  const [tasks, notes, remindersForUser] = await Promise.all([
    db
      .select(taskSelection)
      .from(applicationTasks)
      .where(inArray(applicationTasks.application_id, ids))
      .orderBy(asc(applicationTasks.position), asc(applicationTasks.created_at)),
    db
      .select(noteSelection)
      .from(applicationNotes)
      .where(inArray(applicationNotes.application_id, ids))
      .orderBy(desc(applicationNotes.created_at)),
    db
      .select(reminderSelection)
      .from(reminders)
      .where(inArray(reminders.application_id, ids))
      .orderBy(asc(reminders.send_at)),
  ]);

  const grouped = <T extends { readonly applicationId: string }>(rows: readonly T[]) => {
    const map = new Map<string, T[]>();
    for (const row of rows) {
      const list = map.get(row.applicationId) ?? [];
      list.push(row);
      map.set(row.applicationId, list);
    }
    return map;
  };

  const taskMap = grouped(tasks);
  const noteMap = grouped(notes);
  // A reminder may be attached to a scholarship rather than an application;
  // those are not board rows and are left out instead of being mis-keyed.
  const reminderMap = grouped(
    remindersForUser.filter(
      (row): row is SelectedReminder & { readonly applicationId: string } =>
        row.applicationId !== null,
    ),
  );

  return owned.map((application) =>
    trackerEntrySchema.parse({
      ...application,
      tasks: (taskMap.get(application.id) ?? []).map(toTask),
      notes: (noteMap.get(application.id) ?? []).map(toNote),
      reminders: (reminderMap.get(application.id) ?? []).map(toReminder),
    }),
  );
}

/** Adds a checklist item at the end of the list. `null` means not owned. */
export async function createTask(
  db: ServerDatabase,
  userId: string,
  applicationId: string,
  input: TaskInput,
): Promise<ApplicationTask | null> {
  const parsed = taskInputSchema.parse(input);
  const owned = await ownedApplication(db, userId, applicationId);
  if (!owned) return null;

  const counted = await db
    .select({ next: sql<number>`count(*)::int` })
    .from(applicationTasks)
    .where(eq(applicationTasks.application_id, applicationId));

  const rows = await db
    .insert(applicationTasks)
    .values({
      application_id: applicationId,
      label: parsed.label,
      position: counted[0]?.next ?? 0,
    })
    .returning(taskSelection);

  const row = rows[0];
  if (!row) throw new Error("task insert returned no row");
  return toTask(row);
}

/** Ticks or unticks one owned checklist item. `null` means absent or not owned. */
export async function setTaskDone(
  db: ServerDatabase,
  userId: string,
  applicationId: string,
  taskId: string,
  done: boolean,
): Promise<ApplicationTask | null> {
  const owned = await ownedApplication(db, userId, applicationId);
  if (!owned) return null;

  const rows = await db
    .update(applicationTasks)
    .set({ done })
    .where(and(eq(applicationTasks.id, taskId), eq(applicationTasks.application_id, applicationId)))
    .returning(taskSelection);

  const row = rows[0];
  return row ? toTask(row) : null;
}

/** Removes one owned checklist item. `false` means absent or not owned. */
export async function deleteTask(
  db: ServerDatabase,
  userId: string,
  applicationId: string,
  taskId: string,
): Promise<boolean> {
  const owned = await ownedApplication(db, userId, applicationId);
  if (!owned) return false;

  const rows = await db
    .delete(applicationTasks)
    .where(and(eq(applicationTasks.id, taskId), eq(applicationTasks.application_id, applicationId)))
    .returning({ id: applicationTasks.id });

  return rows.length > 0;
}

/** Adds a note to an owned application. `null` means not owned. */
export async function createNote(
  db: ServerDatabase,
  userId: string,
  applicationId: string,
  input: NoteInput,
): Promise<ApplicationNote | null> {
  const parsed = noteInputSchema.parse(input);
  const owned = await ownedApplication(db, userId, applicationId);
  if (!owned) return null;

  const rows = await db
    .insert(applicationNotes)
    .values({ application_id: applicationId, body: parsed.body })
    .returning(noteSelection);

  const row = rows[0];
  if (!row) throw new Error("note insert returned no row");
  return toNote(row);
}

/** Removes one owned note. `false` means absent or not owned. */
export async function deleteNote(
  db: ServerDatabase,
  userId: string,
  applicationId: string,
  noteId: string,
): Promise<boolean> {
  const owned = await ownedApplication(db, userId, applicationId);
  if (!owned) return false;

  const rows = await db
    .delete(applicationNotes)
    .where(and(eq(applicationNotes.id, noteId), eq(applicationNotes.application_id, applicationId)))
    .returning({ id: applicationNotes.id });

  return rows.length > 0;
}

export type CreateReminderResult =
  | { readonly ok: true; readonly reminder: Reminder; readonly created: boolean }
  | { readonly ok: false; readonly reason: "no-deadline" | "past" };

/**
 * Schedules one reminder from the saved deadline.
 *
 * `null` means the application is not owned. A deadline that is silent, or a
 * lead time that has already passed, is refused rather than moved to a time the
 * user did not choose.
 */
export async function createReminder(
  db: ServerDatabase,
  userId: string,
  applicationId: string,
  input: ReminderInput,
  now: Date = new Date(),
): Promise<CreateReminderResult | null> {
  const parsed = reminderInputSchema.parse(input);
  const owned = await ownedApplication(db, userId, applicationId);
  if (!owned) return null;

  const sendAt = reminderSendAt(owned.deadline, parsed.daysBefore);
  if (sendAt === null) return { ok: false, reason: "no-deadline" };
  if (Date.parse(sendAt) <= now.getTime()) return { ok: false, reason: "past" };

  const existing = await db
    .select(reminderSelection)
    .from(reminders)
    .where(
      and(eq(reminders.application_id, applicationId), eq(reminders.send_at, new Date(sendAt))),
    )
    .limit(1);

  const duplicate = existing[0];
  if (duplicate) return { ok: true, reminder: toReminder(duplicate), created: false };

  const rows = await db
    .insert(reminders)
    .values({
      user_id: userId,
      application_id: applicationId,
      scholarship_id: owned.scholarshipId,
      channel: "email",
      status: "scheduled",
      send_at: new Date(sendAt),
    })
    .returning(reminderSelection);

  const row = rows[0];
  if (!row) throw new Error("reminder insert returned no row");
  return { ok: true, reminder: toReminder(row), created: true };
}

/** Removes one owned reminder. `false` means absent or not owned. */
export async function deleteReminder(
  db: ServerDatabase,
  userId: string,
  applicationId: string,
  reminderId: string,
): Promise<boolean> {
  const owned = await ownedApplication(db, userId, applicationId);
  if (!owned) return false;

  const rows = await db
    .delete(reminders)
    .where(and(eq(reminders.id, reminderId), eq(reminders.application_id, applicationId)))
    .returning({ id: reminders.id });

  return rows.length > 0;
}
