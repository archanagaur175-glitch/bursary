import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";

import { createDatabase, requireDatabaseUrl } from "@bursary/db";
import { scholarshipFilterSchema } from "@bursary/schema";

import { searchScholarships } from "./query";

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

const parse = (input: Record<string, unknown> = {}) => scholarshipFilterSchema.parse(input);

describe.skipIf(!ready)("the search query", { timeout: 30_000 }, () => {
  // One repeatable-read snapshot per call, so the total, the facet counts and
  // the page all describe the same catalogue: the pipeline suites insert and
  // remove transient awards in parallel, and D048 issues those statements
  // together rather than one after another.
  const search = (input: Record<string, unknown> = {}) => {
    if (!database) return Promise.reject(new Error("no db"));
    const db = database.db;
    return db.transaction(
      async (tx) => searchScholarships(tx as unknown as typeof db, parse(input)),
      { isolationLevel: "repeatable read" },
    );
  };

  it("returns the page, the total and a facet total that agrees", async () => {
    const result = await search();
    expect(result.facets.total).toBe(result.total);
    expect(result.rows.length).toBe(Math.min(result.total, 24));
    expect(result.pageCount).toBe(Math.ceil(result.total / 24));
  });

  it("gives the level facet a self-excluded count", async () => {
    const all = await search();
    const filtered = await search({ levels: ["pg"] });
    expect(filtered.total).toBeLessThanOrEqual(all.total);
    expect(filtered.facets.levels["pg"] ?? 0).toBe(filtered.total);
    expect(filtered.rows.every((row) => row.levels.includes("pg"))).toBe(true);
  });

  it("keeps the other facets unexcluded when one filter is active", async () => {
    const filtered = await search({ levels: ["pg"] });
    const all = await search();
    // Silent effort is unknown and stays out of the effort facet (CR-17);
    // every stated effort still counts once against the filtered total.
    const statedEffort = sumCounts(filtered.facets.effort);
    expect(statedEffort).toBeLessThanOrEqual(filtered.total);
    expect(statedEffort).toBeGreaterThan(0);
    expect(Object.values(filtered.facets.effort).every((count) => count <= filtered.total)).toBe(
      true,
    );
    // Status is never null, so its self-excluded count covers every match.
    expect(sumCounts(filtered.facets.status)).toBe(filtered.total);
    // A level facet counts an award once per stated level, so an award that
    // states pg and phd legitimately pushes the sum above the award total.
    expect(sumCounts(all.facets.levels)).toBeGreaterThanOrEqual(all.total);
    expect(Object.values(all.facets.levels).every((count) => count <= all.total)).toBe(true);
  });

  it("matches nothing when an amount range has no currency", async () => {
    expect((await search({ amountMin: 1000 })).total).toBe(0);
  });

  it("honours includeUnknown for deadlines", async () => {
    const bounded = await search({ deadlineBefore: "2030-01-01", includeUnknown: false });
    expect(bounded.rows.every((row) => row.nextDeadline !== null)).toBe(true);
    const inclusive = await search({ deadlineBefore: "2030-01-01" });
    expect(inclusive.total).toBeGreaterThanOrEqual(bounded.total);
  });

  it("paginates without repeating a row", async () => {
    const first = await search({ pageSize: 5 });
    const second = await search({ pageSize: 5, page: 2 });
    const overlap = first.rows.filter((row) =>
      second.rows.some((other) => other.slug === row.slug),
    );
    expect(overlap).toEqual([]);
  });

  // Six round-trips to a hosted database, so the harness needs more than the 5 s default:
  // the budget below is the assertion, and a cold connection is not a slow query.
  it(
    "stays inside the latency budget",
    async () => {
      await search();
      const runs = 5;
      const started = performance.now();
      for (let index = 0; index < runs; index += 1) await search();
      const average = (performance.now() - started) / runs;
      console.log(`search average ${average.toFixed(1)} ms over ${runs} runs`);
      expect(average).toBeLessThan(2000);
    },
    30_000,
  );
});

function sumCounts(counts: Record<string, number>): number {
  return Object.values(counts).reduce((total, value) => total + value, 0);
}
