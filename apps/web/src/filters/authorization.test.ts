import { randomUUID } from "node:crypto";

import { inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { createDatabase, rateLimits, requireDatabaseUrl, user } from "@bursary/db";
import { scholarshipFilterSchema } from "@bursary/schema";

/**
 * Saved filters are written through server actions, which are public endpoints.
 * Each action re-reads the session and scopes its statement by `user_id`, so a
 * filter id from another account must produce the same "no longer exists"
 * answer as an id that was never issued — and must leave the row, its alerts and
 * its digests untouched. The query layer is the real one; only the session, the
 * pool and Next's cache are mocked.
 */
const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  pool: { current: null as unknown },
}));

vi.mock("../auth/session", () => ({ getSession: mocks.getSession }));

vi.mock("../db/server", () => ({ serverDatabase: () => mocks.pool.current }));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { removeFilterAction, sendDigestAction, setFilterAlertsAction } from "@/src/filters/actions";
import { latestDigests, loadSavedFilter, saveFilter } from "@/src/filters/query";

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
      sql`SELECT to_regclass('public.saved_filters') AS table_name`,
    )) as Array<{ table_name: string | null }>;
    return Boolean(result[0]?.table_name);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const ownerId = `test-filter-authz-${randomUUID()}`;
const strangerId = `test-filter-authz-${randomUUID()}`;

type Identity = "owner" | "stranger" | null;
let current: Identity = null;

beforeAll(async () => {
  mocks.pool.current = database?.db ?? null;
  if (database && ready) {
    await database.db
      .insert(user)
      .values([
        {
          id: ownerId,
          name: "Filters Owner",
          email: `owner-${randomUUID()}@example.org`,
          emailVerified: true,
        },
        {
          id: strangerId,
          name: "Filters Stranger",
          email: `stranger-${randomUUID()}@example.org`,
          emailVerified: true,
        },
      ])
      .onConflictDoNothing();
  }
});

beforeEach(() => {
  mocks.getSession.mockReset();
  mocks.getSession.mockImplementation(async () => {
    if (current === null) return null;
    const owner = current === "owner";
    return {
      user: {
        id: owner ? ownerId : strangerId,
        email: owner ? "owner@example.org" : "stranger@example.org",
      },
    };
  });
});

afterAll(async () => {
  if (database && ready) {
    // Saved filters and their digests cascade from the user.
    await database.db.delete(rateLimits).where(inArray(rateLimits.bucket, [ownerId, strangerId]));
    await database.db.delete(user).where(inArray(user.id, [ownerId, strangerId]));
  }
  await database?.close();
});

const db = () => {
  if (!database) throw new Error("no database");
  return database.db;
};

const filter = scholarshipFilterSchema.parse({ levels: ["pg"], studyCountries: ["DE"] });

describe.skipIf(!ready)("saved-filter actions are owner-scoped", { timeout: 30_000 }, () => {
  it("refuses every action without a session", async () => {
    current = null;
    const id = randomUUID();

    const results = [
      await setFilterAlertsAction({ id, alertsEnabled: true }),
      await removeFilterAction({ id }),
      await sendDigestAction({ id }),
    ];

    for (const result of results) {
      expect(result.ok).toBe(false);
      expect(result.message).toMatch(/session has ended/i);
    }
  });

  it("answers a foreign filter like a missing one and changes nothing", async () => {
    const saved = await saveFilter(db(), ownerId, { name: "Owner's filter", query: filter });
    const missing = randomUUID();
    current = "stranger";

    const FOREIGN = "That saved filter no longer exists.";

    expect(await setFilterAlertsAction({ id: saved.id, alertsEnabled: true })).toEqual({
      ok: false,
      message: FOREIGN,
    });
    expect(await setFilterAlertsAction({ id: missing, alertsEnabled: true })).toEqual({
      ok: false,
      message: FOREIGN,
    });
    expect(await removeFilterAction({ id: saved.id })).toEqual({ ok: false, message: FOREIGN });
    expect(await removeFilterAction({ id: missing })).toEqual({ ok: false, message: FOREIGN });
    expect(await sendDigestAction({ id: saved.id })).toEqual({ ok: false, message: FOREIGN });
    expect(await sendDigestAction({ id: missing })).toEqual({ ok: false, message: FOREIGN });

    // The owner's row is unchanged and no digest was recorded for anyone.
    const stillThere = await loadSavedFilter(db(), ownerId, saved.id);
    expect(stillThere?.alertsEnabled).toBe(false);
    expect((await latestDigests(db(), ownerId, [saved.id])).size).toBe(0);
    expect((await latestDigests(db(), strangerId, [saved.id])).size).toBe(0);

    // A malformed id is the same answer, not a validation hint.
    expect(await removeFilterAction({ id: "not-a-uuid" })).toEqual({ ok: false, message: FOREIGN });
  });

  it("lets the owner toggle alerts, record a digest and delete their own filter", async () => {
    const saved = await saveFilter(db(), ownerId, { name: "Mine", query: filter });
    current = "owner";

    const toggled = await setFilterAlertsAction({ id: saved.id, alertsEnabled: true });
    expect(toggled).toMatchObject({ ok: true, message: "Alerts turned on." });
    expect((await loadSavedFilter(db(), ownerId, saved.id))?.alertsEnabled).toBe(true);

    // The console transport logs a redacted line; the assertion is the row.
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const sent = await sendDigestAction({ id: saved.id });
    log.mockRestore();

    expect(sent.ok).toBe(true);
    expect(sent.message).toMatch(/Recorded a digest|Sent a digest/);
    expect((await latestDigests(db(), ownerId, [saved.id])).size).toBe(1);
    // A stranger still cannot read that digest line through their own scope.
    expect((await latestDigests(db(), strangerId, [saved.id])).size).toBe(0);

    const removed = await removeFilterAction({ id: saved.id });
    expect(removed).toMatchObject({ ok: true, message: "Filter deleted." });
    expect(await loadSavedFilter(db(), ownerId, saved.id)).toBeNull();
  });
});
