import { randomUUID } from "node:crypto";

import { eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import {
  alertDigests,
  applicationNotes,
  applications,
  applicationTasks,
  createDatabase,
  notifications,
  profiles,
  reminders,
  requireDatabaseUrl,
  savedFilters,
  savedScholarships,
  scholarships,
  user,
} from "./index.js";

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
      sql`SELECT to_regclass('public.profiles') AS profiles, to_regclass('public."user"') AS users`,
    )) as Array<{ profiles: string | null; users: string | null }>;
    return Boolean(result[0]?.profiles && result[0]?.users);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const userId = `test-cascade-${randomUUID()}`;
const email = `test-cascade-${randomUUID()}@example.org`;

afterAll(async () => {
  if (database && ready) {
    // The whole fixture cascades from the user; this is only a safety net.
    await database.db.delete(user).where(eq(user.id, userId));
  }
  await database?.close();
});

const db = () => {
  if (!database) throw new Error("no database");
  return database.db;
};

describe.skipIf(!ready)("user foreign keys", { timeout: 30_000 }, () => {
  it("refuses a profile row for an account that does not exist", async () => {
    const orphanId = `test-orphan-${randomUUID()}`;
    const caught = await db()
      .insert(profiles)
      .values({ user_id: orphanId, education_level: "pg" })
      .then(
        () => null,
        (error: unknown) => error,
      );
    const cause =
      caught && typeof caught === "object" && "cause" in caught
        ? (caught.cause as { code?: string } | undefined)
        : undefined;
    expect(cause?.code).toBe("23503");
  });

  it("removes profile, tracker, reminders, filters, digests and notifications when the user is deleted", async () => {
    const [scholarship] = await db().select({ id: scholarships.id }).from(scholarships).limit(1);
    if (!scholarship) return;

    await db()
      .insert(user)
      .values({ id: userId, name: "Cascade Test", email, emailVerified: true });

    await db().insert(profiles).values({ user_id: userId, education_level: "pg" });
    await db()
      .insert(savedScholarships)
      .values({ user_id: userId, scholarship_id: scholarship.id });
    await db()
      .insert(notifications)
      .values({ user_id: userId, title: "Reminder", body: "A deadline is near." });

    const [application] = await db()
      .insert(applications)
      .values({ user_id: userId, scholarship_id: scholarship.id, stage: "saved" })
      .returning({ id: applications.id });
    if (!application) throw new Error("application was not created");

    await db()
      .insert(applicationTasks)
      .values({ application_id: application.id, label: "Draft statement" });
    await db()
      .insert(applicationNotes)
      .values({ application_id: application.id, body: "Reference 42." });
    await db()
      .insert(reminders)
      .values({
        user_id: userId,
        application_id: application.id,
        scholarship_id: scholarship.id,
        send_at: new Date("2027-01-08T09:00:00.000Z"),
      });

    const [filter] = await db()
      .insert(savedFilters)
      .values({ user_id: userId, name: "PG in Germany", query: {} })
      .returning({ id: savedFilters.id });
    if (!filter) throw new Error("saved filter was not created");
    await db()
      .insert(alertDigests)
      .values({
        user_id: userId,
        saved_filter_id: filter.id,
        period_start: "2026-12-06",
        period_end: "2026-12-13",
        status: "sent",
        sent_at: new Date("2026-12-13T09:00:00.000Z"),
        payload: {},
      });

    await db().delete(user).where(eq(user.id, userId));

    const count = async (table: string, column: string, value: string) => {
      const rows = await db().execute(
        sql`select count(*)::int as n from ${sql.identifier(table)} where ${sql.identifier(column)} = ${value}`,
      );
      return (rows as unknown as Array<{ n: number }>)[0]?.n;
    };

    expect(await count("profiles", "user_id", userId)).toBe(0);
    expect(await count("saved_scholarships", "user_id", userId)).toBe(0);
    expect(await count("applications", "user_id", userId)).toBe(0);
    expect(await count("application_tasks", "application_id", application.id)).toBe(0);
    expect(await count("application_notes", "application_id", application.id)).toBe(0);
    expect(await count("reminders", "user_id", userId)).toBe(0);
    expect(await count("saved_filters", "user_id", userId)).toBe(0);
    expect(await count("alert_digests", "saved_filter_id", filter.id)).toBe(0);
    expect(await count("notifications", "user_id", userId)).toBe(0);
  });
});
