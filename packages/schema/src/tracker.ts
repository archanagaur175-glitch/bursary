/**
 * The board's contract: an application plus the checklist, notes and reminders
 * that hang off it.
 *
 * Every child row belongs to an application, and the application belongs to a
 * `user_id`, so ownership is decided once and a child can never be addressed on
 * its own. A reminder stores the instant it should fire, not the deadline it
 * was derived from: the saved deadline is a snapshot and the reminder must not
 * move when the catalogue rolls forward.
 */
import { z } from "./zod.js";

import { applicationIdSchema, applicationSchema } from "./application.js";
import { dateOnly, nonEmptyText, timestamp } from "./common.js";
import { REMINDER_CHANNELS, REMINDER_STATUSES } from "./enums.js";

/** The three lead times the interface offers, in days before the deadline. */
export const TRACKER_REMINDER_OFFSETS = [7, 3, 1] as const;

export const trackerReminderOffsetSchema = z.literal(7).or(z.literal(3)).or(z.literal(1));

export type TrackerReminderOffset = z.infer<typeof trackerReminderOffsetSchema>;

export const taskLabelSchema = z.string().trim().min(1).max(300);

export const applicationTaskSchema = z.strictObject({
  id: applicationIdSchema,
  applicationId: applicationIdSchema,
  label: taskLabelSchema,
  done: z.boolean(),
  dueAt: dateOnly.nullable(),
  position: z.number().int().min(0).max(32767),
  createdAt: timestamp,
});

export type ApplicationTask = z.infer<typeof applicationTaskSchema>;

/** A checklist item is a short statement, so an empty line is not a task. */
export const taskInputSchema = z.strictObject({ label: taskLabelSchema });

export type TaskInput = z.infer<typeof taskInputSchema>;

export const taskPatchSchema = z.strictObject({ done: z.boolean() });

export type TaskPatch = z.infer<typeof taskPatchSchema>;

export const applicationNoteSchema = z.strictObject({
  id: applicationIdSchema,
  applicationId: applicationIdSchema,
  body: nonEmptyText,
  createdAt: timestamp,
  updatedAt: timestamp,
});

export type ApplicationNote = z.infer<typeof applicationNoteSchema>;

export const noteInputSchema = z.strictObject({ body: nonEmptyText });

export type NoteInput = z.infer<typeof noteInputSchema>;

export const reminderSchema = z.strictObject({
  id: applicationIdSchema,
  applicationId: applicationIdSchema,
  channel: z.enum(REMINDER_CHANNELS),
  status: z.enum(REMINDER_STATUSES),
  sendAt: timestamp,
  sentAt: timestamp.nullable(),
  createdAt: timestamp,
});

export type Reminder = z.infer<typeof reminderSchema>;

/**
 * A lead time rather than a date: the stored instant is derived from the saved
 * deadline once, so the client cannot schedule a reminder for an arbitrary time
 * the user never chose from a calendar.
 */
export const reminderInputSchema = z.strictObject({
  daysBefore: trackerReminderOffsetSchema,
});

export type ReminderInput = z.infer<typeof reminderInputSchema>;

export const trackerEntrySchema = applicationSchema.extend({
  tasks: z.array(applicationTaskSchema),
  notes: z.array(applicationNoteSchema),
  reminders: z.array(reminderSchema),
});

export type TrackerEntry = z.infer<typeof trackerEntrySchema>;
