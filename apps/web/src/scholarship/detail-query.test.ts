import { afterAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";

import { createDatabase, requireDatabaseUrl } from "@bursary/db";

import { loadScholarshipDetail } from "./detail-query";

function openDatabase() {
  try {
    requireDatabaseUrl();
    return createDatabase();
  } catch {
    return null;
  }
}

const database = openDatabase();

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

const ready = await hasSchema();

afterAll(async () => {
  await database?.close();
});

describe.skipIf(!ready)("the scholarship detail loader", () => {
  it("returns the record, its eligibility and its quotes", async () => {
    const detail = await loadScholarshipDetail(
      database!.db,
      "intermaths-erasmus-mundus-joint-master",
    );

    expect(detail).not.toBeNull();
    expect(detail).toMatchObject({
      slug: "intermaths-erasmus-mundus-joint-master",
      amountMin: 1400,
      amountMax: 1400,
      currency: "EUR",
      status: "active",
    });
    expect(detail?.levels).toContain("pg");
    expect(detail?.studyCountries).toEqual(expect.arrayContaining(["IT", "DE"]));
    expect(detail?.evidence.map((quote) => quote.fieldPath)).toEqual(
      expect.arrayContaining(["eligibility.levels", "eligibility.study_countries"]),
    );
    expect(detail?.evidence.every((quote) => quote.snippet.length > 0)).toBe(true);
  });

  it("returns null for an unknown slug", async () => {
    expect(await loadScholarshipDetail(database!.db, "no-such-scholarship")).toBeNull();
  });
});
