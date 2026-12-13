/**
 * The reminder job: find the reminders that are due and hand them to the mail
 * interface.
 *
 * A reminder row is a promise the applicant made to themselves, so it is only
 * marked `sent` after the transport accepted the message; a refused message
 * stays `scheduled` and can be retried rather than disappearing. The selection
 * is scoped by `user_id` when the tracker asks on the applicant's behalf and
 * otherwise reads every due row, which is the shape the Phase 4 scheduled job
 * will reuse.
 *
 * The wording is pure so it can be tested without a mailbox, and it repeats the
 * saved deadline instead of the catalogue's current one: the tracker keeps the
 * date the provider stated when the award was saved (D041).
 */
import { and, asc, eq, lte } from "drizzle-orm";

import type { createDatabase } from "@bursary/db";
import { applications, reminders, scholarships, user } from "@bursary/db";

import type { Mailer } from "../mail/mailer";
import { formatDate } from "../search/labels";

export type ReminderDatabase = ReturnType<typeof createDatabase>["db"];

/** How many reminders one run may deliver before the next run takes over. */
export const REMINDER_BATCH_LIMIT = 50;

export interface ReminderEmailInput {
  readonly title: string;
  readonly deadline: string | null;
  readonly slug: string;
  readonly origin: string;
}

export interface ReminderEmail {
  readonly subject: string;
  readonly text: string;
}

export function reminderSubject(title: string, deadline: string | null): string {
  return deadline === null
    ? `Reminder: ${title}`
    : `Reminder: ${title} closes ${formatDate(deadline)}`;
}

/**
 * One fact per line, because a mail client may strip markup. The deadline is
 * named only when it is a real date; otherwise the message says it is silent
 * rather than inventing one (D012).
 */
export function reminderEmail(input: ReminderEmailInput): ReminderEmail {
  const deadline =
    input.deadline === null
      ? "The deadline is not stated in your tracker."
      : `Deadline: ${formatDate(input.deadline)}`;

  return {
    subject: reminderSubject(input.title, input.deadline),
    text: [
      `This is the reminder you set for "${input.title}".`,
      "",
      deadline,
      "The tracker keeps the date the provider stated when you saved the award.",
      "",
      `Open the award: ${input.origin}/s/${input.slug}`,
      `Your tracker: ${input.origin}/tracker`,
      "",
      "You scheduled this reminder from your tracker. Change or cancel it there.",
    ].join("\n"),
  };
}

export interface DueReminder {
  readonly id: string;
  readonly userId: string;
  readonly recipient: string;
  readonly title: string;
  readonly slug: string;
  readonly deadline: string | null;
  readonly sendAt: Date;
}

export interface LoadDueRemindersOptions {
  /** Present for a session action; omitted for the scheduled job. */
  readonly userId?: string;
  readonly now: Date;
  readonly limit?: number;
}

/**
 * Reminders whose time has come, oldest first. The inner joins mean a reminder
 * that no longer has an application (or whose owner no longer exists) is not
 * deliverable and is skipped rather than crashing the run.
 */
export async function loadDueReminders(
  db: ReminderDatabase,
  options: LoadDueRemindersOptions,
): Promise<DueReminder[]> {
  const rows = await db
    .select({
      id: reminders.id,
      userId: reminders.user_id,
      recipient: user.email,
      title: scholarships.title,
      slug: scholarships.slug,
      deadline: applications.deadline,
      sendAt: reminders.send_at,
    })
    .from(reminders)
    .innerJoin(applications, eq(applications.id, reminders.application_id))
    .innerJoin(scholarships, eq(scholarships.id, applications.scholarship_id))
    .innerJoin(user, eq(user.id, reminders.user_id))
    .where(
      and(
        eq(reminders.status, "scheduled"),
        lte(reminders.send_at, options.now),
        options.userId === undefined ? undefined : eq(reminders.user_id, options.userId),
      ),
    )
    .orderBy(asc(reminders.send_at), asc(reminders.id))
    .limit(options.limit ?? REMINDER_BATCH_LIMIT);

  return rows;
}

export interface DeliverRemindersOptions extends LoadDueRemindersOptions {
  readonly origin: string;
}

export interface DeliverRemindersResult {
  readonly due: number;
  readonly sent: number;
  readonly failed: number;
}

/**
 * Delivers each due reminder and marks it sent only after `send` resolved.
 *
 * One refused message does not stop the run: the next recipient is independent,
 * and the failure stays scheduled so a later attempt can deliver it.
 */
export async function deliverDueReminders(
  db: ReminderDatabase,
  mailer: Mailer,
  options: DeliverRemindersOptions,
): Promise<DeliverRemindersResult> {
  const due = await loadDueReminders(db, options);
  let sent = 0;
  let failed = 0;

  for (const reminder of due) {
    const message = reminderEmail({
      title: reminder.title,
      deadline: reminder.deadline,
      slug: reminder.slug,
      origin: options.origin,
    });

    try {
      await mailer.send({
        to: reminder.recipient,
        subject: message.subject,
        text: message.text,
      });
    } catch (error) {
      failed += 1;
      // Name only: a driver or vendor message can carry configuration.
      console.error("reminder delivery failed:", error instanceof Error ? error.name : "unknown");
      continue;
    }

    await db
      .update(reminders)
      .set({ status: "sent", sent_at: options.now })
      .where(and(eq(reminders.id, reminder.id), eq(reminders.status, "scheduled")));
    sent += 1;
  }

  return { due: due.length, sent, failed };
}
