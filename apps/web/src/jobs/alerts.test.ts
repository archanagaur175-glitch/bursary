import { randomUUID } from "node:crypto";

import { eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";

import { alertDigests, createDatabase, requireDatabaseUrl, savedFilters, user } from "@bursary/db";
import { scholarshipFilterSchema } from "@bursary/schema";

import type { Mailer, MailMessage } from "../mail/mailer";
import { deliverDigests } from "./alerts";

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
      sql`SELECT to_regclass('public.saved_filters') AS filters, to_regclass('public."user"') AS users`,
    )) as Array<{ filters: string | null; users: string | null }>;
    return Boolean(result[0]?.filters && result[0]?.users);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const suffix = randomUUID().slice(0, 8);
const userId = `test-alerts-${suffix}`;
const email = `test-alerts-${suffix}@example.org`;
let filterId: string | null = null;

afterAll(async () => {
  if (!database || !ready) return;

  if (filterId) {
    await database.db.delete(alertDigests).where(eq(alertDigests.saved_filter_id, filterId));
    await database.db.delete(savedFilters).where(eq(savedFilters.id, filterId));
  }
  await database.db.delete(user).where(eq(user.id, userId));
  await database.close();
});

function captureMailer(messages: MailMessage[]): Mailer {
  return {
    kind: "console",
    async send(message) {
      messages.push(message);
      return { id: null };
    },
  };
}

describe.skipIf(!ready)("scheduled digest delivery", { timeout: 30_000 }, () => {
  it("sends one weekly digest per period, skips repeats and retries a failed send", async () => {
    if (!database) return;
    const db = database.db;
    const origin = "https://bursary.test";

    await db.insert(user).values({
      id: userId,
      name: "Alerts Test",
      email,
      emailVerified: false,
    });
    const [filter] = await db
      .insert(savedFilters)
      .values({
        user_id: userId,
        name: `Weekly test ${suffix}`,
        query: scholarshipFilterSchema.parse({}),
        alerts_enabled: true,
        frequency: "weekly",
      })
      .returning({ id: savedFilters.id });
    filterId = filter!.id;

    const messages: MailMessage[] = [];
    const mailer = captureMailer(messages);

    const first = await deliverDigests(db, mailer, {
      now: new Date("2027-02-01T09:00:00.000Z"),
      origin,
      filterIds: [filterId],
    });
    expect(first).toEqual({ filters: 1, sent: 1, skipped: 0, failed: 0 });
    expect(messages).toHaveLength(1);
    expect(messages[0]?.to).toBe(email);
    expect(messages[0]?.subject).toContain(`Weekly test ${suffix}`);
    expect(messages[0]?.text).toContain(origin);

    const firstRows = await db
      .select()
      .from(alertDigests)
      .where(eq(alertDigests.saved_filter_id, filterId));
    expect(firstRows).toHaveLength(1);
    expect(firstRows[0]?.status).toBe("sent");
    expect(firstRows[0]?.period_start).toBe("2027-01-25");
    expect(firstRows[0]?.period_end).toBe("2027-02-01");
    expect(firstRows[0]?.sent_at).not.toBeNull();

    const sameDay = await deliverDigests(db, mailer, {
      now: new Date("2027-02-01T18:00:00.000Z"),
      origin,
      filterIds: [filterId],
    });
    expect(sameDay).toEqual({ filters: 1, sent: 0, skipped: 1, failed: 0 });
    expect(messages).toHaveLength(1);

    const nextWeek = await deliverDigests(db, mailer, {
      now: new Date("2027-02-08T09:00:00.000Z"),
      origin,
      filterIds: [filterId],
    });
    expect(nextWeek.sent).toBe(1);
    expect(messages).toHaveLength(2);

    const secondRows = await db
      .select()
      .from(alertDigests)
      .where(eq(alertDigests.saved_filter_id, filterId));
    expect(secondRows).toHaveLength(2);
    expect(
      secondRows.some(
        (row) => row.period_start === "2027-02-01" && row.period_end === "2027-02-08",
      ),
    ).toBe(true);

    const failing: Mailer = {
      kind: "console",
      async send() {
        throw new Error("transport refused");
      },
    };
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const failed = await deliverDigests(db, failing, {
      now: new Date("2027-02-15T09:00:00.000Z"),
      origin,
      filterIds: [filterId],
    });
    spy.mockRestore();
    expect(failed).toEqual({ filters: 1, sent: 0, skipped: 0, failed: 1 });
    expect(messages).toHaveLength(2);
    const afterFailure = await db
      .select()
      .from(alertDigests)
      .where(eq(alertDigests.saved_filter_id, filterId));
    expect(afterFailure).toHaveLength(2);

    const retry = await deliverDigests(db, mailer, {
      now: new Date("2027-02-16T09:00:00.000Z"),
      origin,
      filterIds: [filterId],
    });
    expect(retry.sent).toBe(1);
    expect(messages).toHaveLength(3);
    expect(messages[2]?.text).toContain(`saved filter "Weekly test ${suffix}"`);

    await db.delete(alertDigests).where(eq(alertDigests.saved_filter_id, filterId));
    await db.delete(savedFilters).where(eq(savedFilters.id, filterId));
    await db.delete(user).where(eq(user.id, userId));
    filterId = null;
  });
});
