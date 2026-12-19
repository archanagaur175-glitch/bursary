import { randomUUID } from "node:crypto";

import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";

import {
  applications,
  createDatabase,
  reminders,
  requireDatabaseUrl,
  scholarships,
  user,
} from "@bursary/db";

import type { Mailer } from "../mail/mailer";

import { deliverDueReminders, reminderEmail, reminderSubject } from "./reminders";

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
      sql`SELECT to_regclass('public.reminders') AS table_name`,
    )) as Array<{ table_name: string | null }>;
    return Boolean(result[0]?.table_name);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const userId = `test-reminders-${randomUUID()}`;
const email = `test-reminders-${randomUUID()}@example.org`;
const scopedOwnerId = `test-reminders-${randomUUID()}`;
const scopedOtherId = `test-reminders-${randomUUID()}`;
const scopedOwnerEmail = `test-reminders-${randomUUID()}@example.org`;
const scopedOtherEmail = `test-reminders-${randomUUID()}@example.org`;

afterAll(async () => {
  if (database && ready) {
    // Reminders cascade from the application.
    await database.db
      .delete(applications)
      .where(inArray(applications.user_id, [userId, scopedOwnerId, scopedOtherId]));
    await database.db.delete(user).where(inArray(user.id, [userId, scopedOwnerId, scopedOtherId]));
  }
  await database?.close();
});

const db = () => {
  if (!database) throw new Error("no database");
  return database.db;
};

describe("reminder wording", () => {
  it("names the deadline in the subject when one is stored", () => {
    expect(reminderSubject("DAAD scholarship", "2027-01-15")).toBe(
      "Reminder: DAAD scholarship closes 15 Jan 2027",
    );
    expect(reminderSubject("DAAD scholarship", null)).toBe("Reminder: DAAD scholarship");
  });

  it("writes plain text with the saved deadline and two links", () => {
    const message = reminderEmail({
      title: 'DAAD "Study" award',
      deadline: "2027-01-15",
      slug: "daad-study-award",
      origin: "http://localhost:3000",
    });

    expect(message.subject).toContain("15 Jan 2027");
    expect(message.text).toContain("Deadline: 15 Jan 2027");
    expect(message.text).toContain("keeps the date the provider stated");
    expect(message.text).toContain("http://localhost:3000/s/daad-study-award");
    expect(message.text).toContain("http://localhost:3000/tracker");
  });

  it("says the deadline is silent rather than inventing one", () => {
    const message = reminderEmail({
      title: "Silent award",
      deadline: null,
      slug: "silent",
      origin: "http://localhost:3000",
    });

    expect(message.subject).toBe("Reminder: Silent award");
    expect(message.text).toContain("deadline is not stated");
    expect(message.text).not.toContain("Deadline:");
  });
});

describe.skipIf(!ready)("reminder delivery", { timeout: 30_000 }, () => {
  it("marks a due reminder sent only after the transport accepts it", async () => {
    const [scholarship] = await db().select({ id: scholarships.id }).from(scholarships).limit(1);
    if (!scholarship) return; // A database without the seeded catalogue proves nothing here.

    await db()
      .insert(user)
      .values({ id: userId, name: "Reminder Test", email, emailVerified: true });

    const [application] = await db()
      .insert(applications)
      .values({
        user_id: userId,
        scholarship_id: scholarship.id,
        stage: "saved",
        deadline: "2027-01-15",
      })
      .returning({ id: applications.id });

    const [reminder] = await db()
      .insert(reminders)
      .values({
        user_id: userId,
        application_id: application!.id,
        scholarship_id: scholarship.id,
        channel: "email",
        status: "scheduled",
        send_at: new Date("2026-12-10T09:00:00.000Z"),
      })
      .returning({ id: reminders.id });

    const sentTo: string[] = [];
    const mailer: Mailer = {
      kind: "resend",
      async send(message) {
        sentTo.push(message.to);
        return { id: "stub-message" };
      },
    };
    const now = new Date("2026-12-13T00:00:00.000Z");

    // Another account's run must not see this row.
    const foreign = await deliverDueReminders(db(), mailer, {
      userId: `test-reminders-${randomUUID()}`,
      now,
      origin: "http://localhost:3000",
    });
    expect(foreign).toEqual({ due: 0, sent: 0, failed: 0 });

    const result = await deliverDueReminders(db(), mailer, {
      userId,
      now,
      origin: "http://localhost:3000",
    });

    expect(result).toEqual({ due: 1, sent: 1, failed: 0 });
    expect(sentTo).toEqual([email]);

    const [row] = await db()
      .select({ status: reminders.status, sentAt: reminders.sent_at })
      .from(reminders)
      .where(eq(reminders.id, reminder!.id));
    expect(row?.status).toBe("sent");
    expect(row?.sentAt?.toISOString()).toBe(now.toISOString());

    // A second run has nothing left to deliver.
    const again = await deliverDueReminders(db(), mailer, {
      userId,
      now,
      origin: "http://localhost:3000",
    });
    expect(again).toEqual({ due: 0, sent: 0, failed: 0 });
  });

  it("leaves a reminder scheduled when the transport refuses it", async () => {
    const [scholarship] = await db().select({ id: scholarships.id }).from(scholarships).limit(1);
    if (!scholarship) return;

    await db()
      .insert(user)
      .values({ id: userId, name: "Reminder Test", email, emailVerified: true })
      .onConflictDoNothing();

    const [application] = await db()
      .insert(applications)
      .values({
        user_id: userId,
        scholarship_id: scholarship.id,
        stage: "saved",
        deadline: "2027-02-15",
      })
      .onConflictDoUpdate({
        target: [applications.user_id, applications.scholarship_id],
        set: { deadline: "2027-02-15" },
      })
      .returning({ id: applications.id });

    const [reminder] = await db()
      .insert(reminders)
      .values({
        user_id: userId,
        application_id: application!.id,
        scholarship_id: scholarship.id,
        channel: "email",
        status: "scheduled",
        send_at: new Date("2027-02-08T09:00:00.000Z"),
      })
      .returning({ id: reminders.id });

    const refused: Mailer = {
      kind: "resend",
      async send() {
        throw new Error("Resend answered 500");
      },
    };
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await deliverDueReminders(db(), refused, {
      userId,
      now: new Date("2027-02-10T00:00:00.000Z"),
      origin: "http://localhost:3000",
    });
    spy.mockRestore();

    expect(result).toEqual({ due: 1, sent: 0, failed: 1 });

    const [row] = await db()
      .select({ status: reminders.status, sentAt: reminders.sent_at })
      .from(reminders)
      .where(eq(reminders.id, reminder!.id));
    expect(row?.status).toBe("scheduled");
    expect(row?.sentAt).toBeNull();
  });

  it("delivers only the run's own reminders, while the job path reads every due row", async () => {
    const [scholarship] = await db().select({ id: scholarships.id }).from(scholarships).limit(1);
    if (!scholarship) return;

    await db()
      .insert(user)
      .values([
        { id: scopedOwnerId, name: "Scoped Owner", email: scopedOwnerEmail, emailVerified: true },
        { id: scopedOtherId, name: "Scoped Other", email: scopedOtherEmail, emailVerified: true },
      ]);

    const [ownerApplication] = await db()
      .insert(applications)
      .values({
        user_id: scopedOwnerId,
        scholarship_id: scholarship.id,
        stage: "saved",
        deadline: "2027-04-15",
      })
      .returning({ id: applications.id });
    const [otherApplication] = await db()
      .insert(applications)
      .values({
        user_id: scopedOtherId,
        scholarship_id: scholarship.id,
        stage: "saved",
        deadline: "2027-04-15",
      })
      .returning({ id: applications.id });

    const [ownerReminder] = await db()
      .insert(reminders)
      .values({
        user_id: scopedOwnerId,
        application_id: ownerApplication!.id,
        scholarship_id: scholarship.id,
        channel: "email",
        status: "scheduled",
        send_at: new Date("2026-12-01T09:00:00.000Z"),
      })
      .returning({ id: reminders.id });
    const [otherReminder] = await db()
      .insert(reminders)
      .values({
        user_id: scopedOtherId,
        application_id: otherApplication!.id,
        scholarship_id: scholarship.id,
        channel: "email",
        status: "scheduled",
        send_at: new Date("2026-12-01T09:00:00.000Z"),
      })
      .returning({ id: reminders.id });

    const scopedTo: string[] = [];
    const scopedMailer: Mailer = {
      kind: "resend",
      async send(message) {
        scopedTo.push(message.to);
        return { id: "stub-message" };
      },
    };
    const now = new Date("2026-12-02T00:00:00.000Z");

    // One account's run sends only its own reminder.
    expect(
      await deliverDueReminders(db(), scopedMailer, {
        userId: scopedOwnerId,
        now,
        origin: "http://localhost:3000",
      }),
    ).toEqual({ due: 1, sent: 1, failed: 0 });
    expect(scopedTo).toEqual([scopedOwnerEmail]);

    const [stillOther] = await db()
      .select({ status: reminders.status })
      .from(reminders)
      .where(eq(reminders.id, otherReminder!.id));
    expect(stillOther?.status).toBe("scheduled");

    // The unscoped job path reads both accounts; only the other row is left.
    const jobTo: string[] = [];
    const jobMailer: Mailer = {
      kind: "resend",
      async send(message) {
        jobTo.push(message.to);
        return { id: "stub-message" };
      },
    };
    expect(
      await deliverDueReminders(db(), jobMailer, { now, origin: "http://localhost:3000" }),
    ).toEqual({ due: 1, sent: 1, failed: 0 });
    expect(jobTo).toEqual([scopedOtherEmail]);

    const [sent] = await db()
      .select({ status: reminders.status })
      .from(reminders)
      .where(eq(reminders.id, ownerReminder!.id));
    expect(sent?.status).toBe("sent");
  });
});
