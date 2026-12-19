import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";

import { createDatabase, requireDatabaseUrl } from "@bursary/db";

import { loadMatchCandidates } from "./query";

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
      sql`SELECT to_regclass('public.scholarships') AS table_name`,
    )) as Array<{ table_name: string | null }>;
    return Boolean(result[0]?.table_name);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();

afterAll(async () => {
  await database?.close();
});

describe.skipIf(!ready)("the match query", { timeout: 30_000 }, () => {
  it("returns every live award, with the eligibility the matcher reads", async () => {
    if (!database) throw new Error("no database");

    // One repeatable-read snapshot for the loader and the expected count: the
    // pipeline suites insert and remove transient awards in parallel, and two
    // separate reads could see different catalogues.
    const db = database.db;
    const { candidates, counted } = await db.transaction(
      async (tx) => {
        const snapshot = tx as unknown as typeof db;
        return {
          candidates: await loadMatchCandidates(snapshot),
          counted: (await snapshot.execute(
            sql`SELECT count(*)::int AS count
                FROM scholarships s
                JOIN scholarship_eligibility e ON e.scholarship_id = s.id
                WHERE s.deleted_at IS NULL`,
          )) as Array<{ count: number }>,
        };
      },
      { isolationLevel: "repeatable read" },
    );

    expect(candidates).toHaveLength(counted[0]?.count ?? 0);
    expect(candidates.length).toBeGreaterThan(0);
    for (const candidate of candidates) {
      expect(candidate.row.slug.length).toBeGreaterThan(0);
      expect(candidate.eligibility.levels.length).toBeGreaterThan(0);
      expect(candidate.eligibility.levels).toEqual(candidate.row.levels);
      expect(Array.isArray(candidate.eligibility.institutions)).toBe(true);
      expect(Array.isArray(candidate.eligibility.language)).toBe(true);
    }
  });

  it("carries stated institutions and languages of study through in camelCase", async () => {
    if (!database) throw new Error("no database");

    const candidates = await loadMatchCandidates(database.db);
    const withInstitutions = candidates.filter(
      (candidate) => candidate.eligibility.institutions.length > 0,
    );
    const withLanguage = candidates.filter(
      (candidate) => candidate.eligibility.language.length > 0,
    );

    expect(withInstitutions.length).toBeGreaterThan(0);
    expect(withLanguage.length).toBeGreaterThan(0);
    expect(
      withInstitutions.every((candidate) =>
        candidate.eligibility.institutions.every((entry) => entry.trim().length > 0),
      ),
    ).toBe(true);
    expect(
      withLanguage.every((candidate) =>
        candidate.eligibility.language.every((entry) => entry.trim().length > 0),
      ),
    ).toBe(true);
  });

  it("carries a stated citizenship restriction through in camelCase", async () => {
    if (!database) throw new Error("no database");

    const candidates = await loadMatchCandidates(database.db);
    const restricted = candidates.filter(
      (candidate) => candidate.eligibility.citizenshipIn.length > 0,
    );
    expect(restricted.length).toBeGreaterThan(0);
    for (const candidate of restricted) {
      expect(candidate.eligibility.citizenshipIn.every((code) => /^[A-Z]{2}$/.test(code))).toBe(
        true,
      );
    }
  });

  it("returns the same order on every call, so ties are reproducible", async () => {
    if (!database) throw new Error("no database");

    // Both loads share one snapshot, so a transient award from a parallel
    // pipeline suite cannot change the second result's set.
    const db = database.db;
    const { first, second } = await db.transaction(
      async (tx) => {
        const snapshot = tx as unknown as typeof db;
        return {
          first: await loadMatchCandidates(snapshot),
          second: await loadMatchCandidates(snapshot),
        };
      },
      { isolationLevel: "repeatable read" },
    );

    expect(second.map((candidate) => candidate.row.slug)).toEqual(
      first.map((candidate) => candidate.row.slug),
    );
  });

  it("loads every candidate inside the latency budget", async () => {
    if (!database) throw new Error("no database");
    await loadMatchCandidates(database.db);
    const runs = 3;
    const started = performance.now();
    for (let index = 0; index < runs; index += 1) {
      await loadMatchCandidates(database.db);
    }
    const average = (performance.now() - started) / runs;
    console.log(`match candidates average ${average.toFixed(1)} ms over ${runs} runs`);
    expect(average).toBeLessThan(1500);
  }, 30_000);
});
