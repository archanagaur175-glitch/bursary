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

describe.skipIf(!ready)("the match query", () => {
  it("returns every live award, with the eligibility the matcher reads", async () => {
    if (!database) throw new Error("no database");

    const candidates = await loadMatchCandidates(database.db);
    const counted = (await database.db.execute(
      sql`SELECT count(*)::int AS count FROM scholarships WHERE deleted_at IS NULL`,
    )) as Array<{ count: number }>;

    expect(candidates).toHaveLength(counted[0]?.count ?? 0);
    expect(candidates.length).toBeGreaterThan(0);
    for (const candidate of candidates) {
      expect(candidate.row.slug.length).toBeGreaterThan(0);
      expect(candidate.eligibility.levels.length).toBeGreaterThan(0);
      expect(candidate.eligibility.levels).toEqual(candidate.row.levels);
    }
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

    const first = await loadMatchCandidates(database.db);
    const second = await loadMatchCandidates(database.db);
    expect(second.map((candidate) => candidate.row.slug)).toEqual(
      first.map((candidate) => candidate.row.slug),
    );
  });

  it(
    "loads every candidate inside the latency budget",
    async () => {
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
    },
    30_000,
  );
});
