import { randomUUID } from "node:crypto";

import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { createDatabase, rateLimits, requireDatabaseUrl } from "@bursary/db";

import { FixedWindowLimiter, limitDecision } from "./rate-limit";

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
      sql`SELECT to_regclass('public.rate_limits') AS table_name`,
    )) as Array<{ table_name: string | null }>;
    return Boolean(result[0]?.table_name);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const baseScope = `test-rate-limit-${randomUUID()}`;
const cleanupScopes = [baseScope, `${baseScope}-second`, `${baseScope}-concurrent`];

afterAll(async () => {
  if (database && ready) {
    await database.db.delete(rateLimits).where(inArray(rateLimits.scope, cleanupScopes));
  }
  await database?.close();
});

const db = () => {
  if (!database) throw new Error("no database");
  return database.db;
};

describe("the fixed-window decision", () => {
  it("allows up to the budget and refuses the next call with a retry delay", () => {
    const resetAt = new Date(61_000);

    expect(limitDecision(1, resetAt, 2, 1_000)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
    expect(limitDecision(2, resetAt, 2, 1_000)).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });
    expect(limitDecision(3, resetAt, 2, 31_000)).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 30,
    });
  });

  it("never reports a negative remainder and rounds the retry up to a second", () => {
    expect(limitDecision(9, new Date(1_250), 2, 1_000)).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 1,
    });
    expect(limitDecision(4, new Date(2_500), 2, 1_000)).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 2,
    });
  });
});

describe.skipIf(!ready)("the shared Postgres rate limiter", { timeout: 30_000 }, () => {
  it("allows the budget, refuses the next call, and resets after expiry", async () => {
    const limiter = new FixedWindowLimiter(baseScope, 2, 60_000);
    const bucket = `bucket-${randomUUID()}`;

    expect(await limiter.check(db(), bucket, 1_000)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
    expect(await limiter.check(db(), bucket, 1_000)).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });
    expect(await limiter.check(db(), bucket, 31_000)).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 30,
    });
    expect(await limiter.check(db(), bucket, 61_000)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
  });

  it("keeps buckets and scopes independent", async () => {
    const limiter = new FixedWindowLimiter(baseScope, 1, 60_000);
    const other = new FixedWindowLimiter(`${baseScope}-second`, 1, 60_000);
    const first = `one-${randomUUID()}`;
    const second = `two-${randomUUID()}`;

    expect((await limiter.check(db(), first, 0)).allowed).toBe(true);
    expect((await limiter.check(db(), second, 0)).allowed).toBe(true);
    expect((await limiter.check(db(), first, 0)).allowed).toBe(false);
    expect((await other.check(db(), first, 0)).allowed).toBe(true);
  });

  it("shares one budget across separate database connections", async () => {
    const limiter = new FixedWindowLimiter(baseScope, 1, 60_000);
    const bucket = `shared-${randomUUID()}`;
    const other = createDatabase();

    try {
      expect((await limiter.check(db(), bucket, 0)).allowed).toBe(true);
      expect((await limiter.check(other.db, bucket, 0)).allowed).toBe(false);
    } finally {
      await other.close();
    }
  });

  it("counts concurrent requests atomically and lets exactly the budget through", async () => {
    const limiter = new FixedWindowLimiter(`${baseScope}-concurrent`, 5, 60_000);
    const bucket = `race-${randomUUID()}`;

    const results = await Promise.all(
      Array.from({ length: 12 }, () => limiter.check(db(), bucket, 1_000)),
    );

    expect(results.filter((result) => result.allowed)).toHaveLength(5);
    expect(results.filter((result) => !result.allowed)).toHaveLength(7);
    const [row] = await db()
      .select({ count: rateLimits.count })
      .from(rateLimits)
      .where(eq(rateLimits.scope, `${baseScope}-concurrent`))
      .limit(1);
    expect(row?.count).toBe(12);
  });
});
