import { randomUUID } from "node:crypto";

import { inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { alertDigests, createDatabase, requireDatabaseUrl, savedFilters, user } from "@bursary/db";
import { digestPayloadSchema, scholarshipFilterSchema } from "@bursary/schema";

import {
  latestDigests,
  loadSavedFilter,
  loadSavedFilters,
  removeFilter,
  saveFilter,
  setFilterAlerts,
} from "./query";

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
const firstUser = `test-filters-${randomUUID()}`;
const otherUser = `test-filters-${randomUUID()}`;

beforeAll(async () => {
  if (database && ready) {
    await database.db
      .insert(user)
      .values(
        [firstUser, otherUser].map((id) => ({
          id,
          name: "Filters Test",
          email: `${id}@example.org`,
          emailVerified: true,
        })),
      )
      .onConflictDoNothing();
  }
});

afterAll(async () => {
  if (database && ready) {
    // Saved filters and their digests cascade from the user.
    await database.db.delete(user).where(inArray(user.id, [firstUser, otherUser]));
  }
  await database?.close();
});

const db = () => {
  if (!database) throw new Error("no database");
  return database.db;
};

const filter = scholarshipFilterSchema.parse({ levels: ["pg"], studyCountries: ["DE"], page: 3 });

describe.skipIf(!ready)("saved filter store", { timeout: 30_000 }, () => {
  it("saves the canonical filter, resetting the page, and lists it for its owner", async () => {
    const saved = await saveFilter(db(), firstUser, { name: "  PhD in Germany  ", query: filter });

    expect(saved.name).toBe("PhD in Germany");
    expect(saved.query?.page).toBe(1);
    expect(saved.alertsEnabled).toBe(false);

    const mine = await loadSavedFilters(db(), firstUser);
    expect(mine.map((row) => row.id)).toContain(saved.id);
    expect(mine.find((row) => row.id === saved.id)?.query?.studyCountries).toEqual(["DE"]);

    const theirs = await loadSavedFilters(db(), otherUser);
    expect(theirs).toHaveLength(0);
  });

  it("keeps a row whose stored query no longer parses, with a null query", async () => {
    const [row] = await db()
      .insert(savedFilters)
      .values({
        user_id: firstUser,
        name: "Written by an older version",
        query: { levels: ["bogus"] },
      })
      .returning({ id: savedFilters.id });

    const loaded = await loadSavedFilter(db(), firstUser, row!.id);
    expect(loaded?.name).toBe("Written by an older version");
    expect(loaded?.query).toBeNull();
  });

  it("only toggles alerts or deletes a row its owner owns", async () => {
    const saved = await saveFilter(db(), firstUser, { name: "Ownership", query: filter });

    expect(await setFilterAlerts(db(), otherUser, saved.id, true)).toBeNull();
    expect(await removeFilter(db(), otherUser, saved.id)).toBe(false);

    const toggled = await setFilterAlerts(db(), firstUser, saved.id, true);
    expect(toggled?.alertsEnabled).toBe(true);

    expect(await removeFilter(db(), firstUser, saved.id)).toBe(true);
    expect(await loadSavedFilter(db(), firstUser, saved.id)).toBeNull();
  });

  it("reports the latest sent digest per filter and ignores an unsent one", async () => {
    const saved = await saveFilter(db(), firstUser, { name: "Digest", query: filter });
    const payload = digestPayloadSchema.parse({
      filterName: "Digest",
      periodStart: "2026-12-06",
      periodEnd: "2026-12-13",
      items: [],
      total: 0,
    });

    await db()
      .insert(alertDigests)
      .values([
        {
          user_id: firstUser,
          saved_filter_id: saved.id,
          period_start: "2026-12-06",
          period_end: "2026-12-13",
          status: "sent",
          sent_at: new Date("2026-12-13T09:00:00.000Z"),
          payload,
        },
        {
          user_id: firstUser,
          saved_filter_id: saved.id,
          period_start: "2026-12-13",
          period_end: "2026-12-20",
          status: "pending",
          sent_at: null,
          payload,
        },
      ]);

    const summaries = await latestDigests(db(), firstUser, [saved.id]);
    expect(summaries.get(saved.id)).toEqual({
      periodEnd: "2026-12-13",
      sentAt: "2026-12-13T09:00:00.000Z",
      total: 0,
    });

    // Another account cannot read this filter's digest line.
    expect(await latestDigests(db(), otherUser, [saved.id])).toHaveLength(0);
  });

  it("reads the whole account's latest sent digests in one scoped call", async () => {
    const saved = await saveFilter(db(), firstUser, { name: "Whole account", query: filter });
    const payload = digestPayloadSchema.parse({
      filterName: "Whole account",
      periodStart: "2026-12-06",
      periodEnd: "2026-12-13",
      items: [],
      total: 2,
    });

    await db()
      .insert(alertDigests)
      .values([
        {
          user_id: firstUser,
          saved_filter_id: saved.id,
          period_start: "2026-12-06",
          period_end: "2026-12-13",
          status: "sent",
          sent_at: new Date("2026-12-13T09:00:00.000Z"),
          payload,
        },
        {
          user_id: firstUser,
          saved_filter_id: saved.id,
          period_start: "2026-12-13",
          period_end: "2026-12-20",
          status: "pending",
          sent_at: null,
          payload,
        },
      ]);

    const summaries = await latestDigests(db(), firstUser);
    expect(summaries.get(saved.id)).toEqual({
      periodEnd: "2026-12-13",
      sentAt: "2026-12-13T09:00:00.000Z",
      total: 2,
    });
    expect((await latestDigests(db(), otherUser)).size).toBe(0);
  });
});
