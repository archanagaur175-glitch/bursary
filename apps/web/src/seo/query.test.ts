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

describe.skipIf(!ready)("the sitemap rows", () => {
  it("lists every live record once, and soft-deleted rows stay out", async () => {
    if (!database) throw new Error("no database");

    const records = await loadSitemapRecords(database.db);
    const slugs = records.map((record) => record.slug);
    expect(slugs.length).toBeGreaterThan(0);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.every((slug) => slug.length > 0)).toBe(true);

    const live = await database.db
      .select({ slug: scholarships.slug })
      .from(scholarships)
      .where(sql`${scholarships.deleted_at} IS NULL`);
    expect(slugs.sort()).toEqual(live.map((row) => row.slug).sort());

    const entries = buildSitemap(records, "https://bursary.example");
    expect(entries).toHaveLength(slugs.length + 1);
    expect(entries[1]?.url).toBe(`https://bursary.example/s/${slugs[0]}`);
  });
});
