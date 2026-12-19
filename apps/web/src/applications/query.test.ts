import { randomUUID } from "node:crypto";

import { and, asc, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { applications, createDatabase, requireDatabaseUrl, scholarships, user } from "@bursary/db";
import type { Application } from "@bursary/schema";

import {
  loadApplicationFor,
  loadApplications,
  removeApplication,
  saveApplication,
  updateApplicationStage,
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
      sql`SELECT to_regclass('public.applications') AS table_name`,
    )) as Array<{ table_name: string | null }>;
    return Boolean(result[0]?.table_name);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const firstUser = `test-applications-${randomUUID()}`;
const otherUser = `test-applications-${randomUUID()}`;

beforeAll(async () => {
  if (database && ready) {
    await database.db
      .insert(user)
      .values(
        [firstUser, otherUser].map((id) => ({
          id,
          name: "Applications Test",
          email: `${id}@example.org`,
          emailVerified: true,
        })),
      )
      .onConflictDoNothing();
  }
});

afterAll(async () => {
  if (database && ready) {
    // Applications cascade from the user.
    await database.db.delete(user).where(inArray(user.id, [firstUser, otherUser]));
  }
  await database?.close();
});

describe.skipIf(!ready)("the application store", { timeout: 30_000 }, () => {
  const db = () => {
    if (!database) throw new Error("no database");
    return database.db;
  };

  /** A live award that states a deadline, so the snapshot can be asserted. */
  async function statedAward() {
    const rows = await db()
      .select({ slug: scholarships.slug, deadline: scholarships.next_deadline })
      .from(scholarships)
      .where(and(isNull(scholarships.deleted_at), isNotNull(scholarships.next_deadline)))
      .orderBy(asc(scholarships.slug))
      .limit(1);

    const row = rows[0];
    if (!row) throw new Error("the catalogue has no live award with a stated deadline");
    return row;
  }

  async function savedFor(
    userId: string,
  ): Promise<{ award: { slug: string; deadline: string | null }; application: Application }> {
    const award = await statedAward();
    const result = await saveApplication(db(), userId, {
      scholarshipSlug: award.slug,
      stage: "saved",
    });
    if (!result) throw new Error("the award could not be saved");
    return { award, application: result.application };
  }

  it("saves once per user and award, snapshotting the stated deadline", async () => {
    await db()
      .delete(applications)
      .where(inArray(applications.user_id, [firstUser, otherUser]));
    const award = await statedAward();

    const first = await saveApplication(db(), firstUser, {
      scholarshipSlug: award.slug,
      stage: "saved",
    });
    expect(first?.created).toBe(true);
    expect(first?.application.scholarshipSlug).toBe(award.slug);
    expect(first?.application.stage).toBe("saved");
    expect(first?.application.deadline).toBe(award.deadline);

    const second = await saveApplication(db(), firstUser, {
      scholarshipSlug: award.slug,
      stage: "preparing",
    });
    expect(second?.created).toBe(false);
    expect(second?.application.id).toBe(first?.application.id);
    expect(second?.application.stage).toBe("saved");
  });

  it("moves the stage without rewriting the saved deadline", async () => {
    const { application } = await savedFor(firstUser);

    const updated = await updateApplicationStage(db(), firstUser, application.id, "submitted");
    expect(updated?.stage).toBe("submitted");
    expect(updated?.deadline).toBe(application.deadline);
    expect(new Date(updated?.updatedAt ?? 0).getTime()).toBeGreaterThanOrEqual(
      new Date(application.updatedAt).getTime(),
    );
  });

  it("answers null for a slug no live award carries", async () => {
    const result = await saveApplication(db(), firstUser, {
      scholarshipSlug: "no-such-award-anywhere",
      stage: "saved",
    });
    expect(result).toBeNull();
  });

  it("keeps one account's rows invisible to another", async () => {
    const { application } = await savedFor(firstUser);

    expect(await loadApplicationFor(db(), otherUser, application.scholarshipSlug)).toBeNull();
    expect(await updateApplicationStage(db(), otherUser, application.id, "offer")).toBeNull();
    expect(await removeApplication(db(), otherUser, application.id)).toBe(false);

    const stillOwned = await loadApplicationFor(db(), firstUser, application.scholarshipSlug);
    expect(stillOwned?.stage).toBe(application.stage);
  });

  it("lists only the user's rows and removes exactly one", async () => {
    const { application } = await savedFor(firstUser);

    const listed = await loadApplications(db(), firstUser);
    expect(listed.some((row) => row.id === application.id)).toBe(true);
    expect(listed.every((row) => row.scholarshipSlug.length > 0)).toBe(true);

    expect(await removeApplication(db(), firstUser, application.id)).toBe(true);
    expect(await removeApplication(db(), firstUser, application.id)).toBe(false);
    expect(await loadApplicationFor(db(), firstUser, application.scholarshipSlug)).toBeNull();
  });

  it("reads the detail page's tracker state inside the latency budget", async () => {
    const { application } = await savedFor(firstUser);
    const slug = application.scholarshipSlug;
    await loadApplicationFor(db(), firstUser, slug);
    const runs = 5;
    const started = performance.now();
    for (let index = 0; index < runs; index += 1) {
      await loadApplicationFor(db(), firstUser, slug);
    }
    const average = (performance.now() - started) / runs;
    console.log(`detail application state average ${average.toFixed(1)} ms over ${runs} runs`);
    expect(average).toBeLessThan(1000);
  }, 30_000);
});
