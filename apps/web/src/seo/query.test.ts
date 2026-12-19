import { sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { createDatabase, requireDatabaseUrl, scholarships } from "@bursary/db";

import { loadSitemapRecords } from "./query";
import { buildSitemap } from "./sitemap";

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

describe.skipIf(!ready)("the sitemap rows", { timeout: 30_000 }, () => {
  it("lists every live record once, and soft-deleted rows stay out", async () => {
    if (!database) throw new Error("no database");

    // One repeatable-read snapshot for the loader and the expected set: the
    // pipeline suites insert and remove transient awards in parallel, and two
    // separate reads could see different catalogues.
    const db = database.db;
    const { records, live } = await db.transaction(
      async (tx) => {
        const snapshot = tx as unknown as typeof db;
        return {
          records: await loadSitemapRecords(snapshot),
          live: await snapshot
            .select({ slug: scholarships.slug })
            .from(scholarships)
            .where(sql`${scholarships.deleted_at} IS NULL`),
        };
      },
      { isolationLevel: "repeatable read" },
    );

    const slugs = records.map((record) => record.slug);
    expect(slugs.length).toBeGreaterThan(0);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.every((slug) => slug.length > 0)).toBe(true);

    expect(slugs.sort()).toEqual(live.map((row) => row.slug).sort());

    const entries = buildSitemap(records, "https://bursary.example");
    expect(entries).toHaveLength(slugs.length + 1);
    expect(entries[1]?.url).toBe(`https://bursary.example/s/${slugs[0]}`);
  });
});
