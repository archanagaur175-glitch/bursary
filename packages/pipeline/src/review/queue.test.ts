import { randomUUID } from "node:crypto";

import { inArray, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { createDatabase, requireDatabaseUrl, reviewQueue } from "@bursary/db";

import { listReviewItems, resolveReviewItem } from "./queue.js";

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
      sql`SELECT to_regclass('public.review_queue') AS table_name`,
    )) as Array<{ table_name: string | null }>;
    return Boolean(result[0]?.table_name);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const created: string[] = [];

afterAll(async () => {
  if (database && ready && created.length > 0) {
    await database.db.delete(reviewQueue).where(inArray(reviewQueue.id, created));
  }
  await database?.close();
});

const db = () => {
  if (!database) throw new Error("no database");
  return database.db;
};

async function insert(status: "pending" | "approved"): Promise<string> {
  const [row] = await db()
    .insert(reviewQueue)
    .values({
      reason: "manual",
      status,
      notes: "created by a test",
      payload: { similarity: 0.61 },
    })
    .returning({ id: reviewQueue.id });
  if (!row) throw new Error("review insert returned no row");
  created.push(row.id);
  return row.id;
}

describe.skipIf(!ready)("review queue store", { timeout: 30_000 }, () => {
  it("lists a pending row, resolves it once and keeps the decision", async () => {
    const id = await insert("pending");

    const pending = await listReviewItems(db(), { status: "pending", reason: null, limit: 200 });
    expect(pending.map((row) => row.id)).toContain(id);

    const wrongReason = await listReviewItems(db(), {
      status: "pending",
      reason: "duplicate",
      limit: 200,
    });
    expect(wrongReason.map((row) => row.id)).not.toContain(id);

    const now = new Date("2026-12-13T10:00:00.000Z");
    const resolved = await resolveReviewItem(db(), {
      id,
      decision: "reject",
      notes: "not a duplicate after all",
      actor: "operator",
      now,
    });

    expect(resolved?.status).toBe("rejected");
    expect(resolved?.resolvedBy).toBe("operator");
    expect(resolved?.resolvedAt?.toISOString()).toBe(now.toISOString());
    expect(resolved?.notes).toBe("not a duplicate after all");

    // A second decision cannot overwrite the first, and an unknown id and a
    // resolved id answer the same null so existence cannot be probed.
    expect(
      await resolveReviewItem(db(), {
        id,
        decision: "approve",
        notes: null,
        actor: "someone-else",
        now,
      }),
    ).toBeNull();
    expect(
      await resolveReviewItem(db(), {
        id: randomUUID(),
        decision: "approve",
        notes: null,
        actor: "operator",
        now,
      }),
    ).toBeNull();
  });

  it("does not resolve a row that was never pending", async () => {
    const id = await insert("approved");

    expect(
      await resolveReviewItem(db(), {
        id,
        decision: "reject",
        notes: null,
        actor: "operator",
        now: new Date("2026-12-13T10:00:00.000Z"),
      }),
    ).toBeNull();
  });

  it("keeps existing notes when a decision brings none", async () => {
    const id = await insert("pending");

    const resolved = await resolveReviewItem(db(), {
      id,
      decision: "approve",
      notes: null,
      actor: "admin",
      now: new Date("2026-12-13T11:00:00.000Z"),
    });

    expect(resolved?.notes).toBe("created by a test");
  });
});
