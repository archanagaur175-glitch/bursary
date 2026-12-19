import { randomUUID } from "node:crypto";

import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createDatabase, profiles, requireDatabaseUrl, user } from "@bursary/db";

import { loadProfile, saveProfile } from "./query";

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
      sql`SELECT to_regclass('public.profiles') AS table_name`,
    )) as Array<{ table_name: string | null }>;
    return Boolean(result[0]?.table_name);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const userId = `test-${randomUUID()}`;

beforeAll(async () => {
  if (database && ready) {
    await database.db
      .insert(user)
      .values({
        id: userId,
        name: "Profile Test",
        email: `${userId}@example.org`,
        emailVerified: true,
      })
      .onConflictDoNothing();
  }
});

afterAll(async () => {
  if (database && ready) {
    // The profile row cascades from the user.
    await database.db.execute(sql`delete from "user" where id = ${userId}`);
  }
  await database?.close();
});

describe.skipIf(!ready)("the profile store", { timeout: 30_000 }, () => {
  const db = () => {
    if (!database) throw new Error("no database");
    return database.db;
  };

  it("returns null for a user who has not answered anything", async () => {
    expect(await loadProfile(db(), `${userId}-missing`)).toBeNull();
  });

  it("round-trips a fractional GPA and its lists", async () => {
    const saved = await saveProfile(db(), userId, {
      educationLevel: "pg",
      citizenship: "DE",
      studyCountries: ["DE", "NL"],
      disciplines: ["Engineering and engineering trades"],
      institutions: ["University of Edinburgh"],
      studyLanguages: ["en", "de"],
      gpa: 3.55,
      gpaScale: 4,
      age: 24,
      needBased: true,
      languageTests: { ielts: 7.5 },
    });

    expect(saved.gpa).toBe(3.55);
    expect(saved.gpaScale).toBe(4);
    expect(saved.studyCountries).toEqual(["DE", "NL"]);
    expect(saved.institutions).toEqual(["University of Edinburgh"]);
    expect(saved.studyLanguages).toEqual(["en", "de"]);

    const loaded = await loadProfile(db(), userId);
    expect(loaded).not.toBeNull();
    expect(loaded?.userId).toBe(userId);
    expect(loaded?.educationLevel).toBe("pg");
    expect(loaded?.languageTests).toEqual({ ielts: 7.5 });
    expect(loaded?.createdAt).toBe(saved.createdAt);
  });

  it("replaces an earlier answer instead of patching it", async () => {
    const before = await loadProfile(db(), userId);
    const after = await saveProfile(db(), userId, { educationLevel: "ug" });

    expect(after.educationLevel).toBe("ug");
    expect(after.citizenship).toBeNull();
    expect(after.studyCountries).toEqual([]);
    expect(after.disciplines).toEqual([]);
    expect(after.institutions).toEqual([]);
    expect(after.studyLanguages).toEqual([]);
    expect(after.gpa).toBeNull();
    expect(after.languageTests).toBeNull();
    expect(after.createdAt).toBe(before?.createdAt);
    expect(new Date(after.updatedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(before?.updatedAt ?? 0).getTime(),
    );
  });

  it("leaves exactly one row for the user", async () => {
    const rows = await db()
      .select({ id: profiles.user_id })
      .from(profiles)
      .where(eq(profiles.user_id, userId));
    expect(rows).toHaveLength(1);
  });
});
