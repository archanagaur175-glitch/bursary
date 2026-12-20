import { randomUUID } from "node:crypto";

import { eq, inArray, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import {
  createDatabase,
  requireDatabaseUrl,
  reviewQueue,
  scholarshipCycles,
  scholarships,
} from "@bursary/db";
import { scholarshipExtractionSchema, type ScholarshipExtraction } from "@bursary/schema";

import { listReviewItems, resolveReviewItem, ReviewPublishError } from "./queue.js";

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
      sql`SELECT to_regclass('public.review_queue') AS table_name`,
    )) as Array<{ table_name: string | null }>;
    return Boolean(result[0]?.table_name);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const created: string[] = [];
const createdScholarships: string[] = [];

afterAll(async () => {
  if (database && ready) {
    if (created.length > 0) {
      await database.db.delete(reviewQueue).where(inArray(reviewQueue.id, created));
    }
    if (createdScholarships.length > 0) {
      await database.db
        .delete(scholarships)
        .where(inArray(scholarships.id, createdScholarships));
    }
  }
  await database?.close();
});

const db = () => {
  if (!database) throw new Error("no database");
  return database.db;
};

async function insert(
  status: "pending" | "approved",
  payload: Record<string, unknown> = { similarity: 0.61 },
): Promise<string> {
  const [row] = await db()
    .insert(reviewQueue)
    .values({
      reason: "manual",
      status,
      notes: "created by a test",
      payload,
    })
    .returning({ id: reviewQueue.id });
  if (!row) throw new Error("review insert returned no row");
  created.push(row.id);
  return row.id;
}

function candidateRecord(suffix: string): ScholarshipExtraction {
  return scholarshipExtractionSchema.parse({
    title: `Cr17 Queued Publish ${suffix}`,
    summary: "A test award queued for review.",
    provider_name: "Example University",
    provider_country: "GB",
    provider_url: "https://example.org",
    source_url: `https://example.org/cr17-queued-${suffix}`,
    award_type: "stipend",
    amount_min: 1000,
    amount_max: 1000,
    currency: "GBP",
    effort: null,
    status: "active",
    recurrence: "annual",
    next_deadline: "2027-01-15",
    eligibility: { levels: ["pg"] },
    evidence: {
      amount_min: "The award is GBP 1,000 per month",
      amount_max: "The award is GBP 1,000 per month",
      currency: "The award is GBP 1,000 per month",
      next_deadline: "Applications close on 15 January 2027",
      "eligibility.levels": "Open to postgraduate applicants",
    },
  });
}

function queuedPayload(record: ScholarshipExtraction): Record<string, unknown> {
  return {
    candidate_url: record.source_url,
    candidate_title: record.title,
    similarity: 0.61,
    candidate: {
      record,
      confidence: 0.8,
      content_hash: "a".repeat(64),
      checked_at: "2027-06-29T10:00:00Z",
      fetched_at: "2027-06-28",
      source_slug: "example-source",
    },
  };
}

describe.skipIf(!ready)("review queue store", { timeout: 30_000 }, () => {
  it("lists a pending row, resolves it once and keeps the decision", async () => {
    const id = await insert("pending");

    const pending = await listReviewItems(db(), { status: "pending", reason: null, limit: 200 });
    expect(pending.map((row) => row.id)).toContain(id);

    const wrongReason = await listReviewItems(db(), {
      status: "pending",
      reason: "duplicate",
      limit: 200,
    });
    expect(wrongReason.map((row) => row.id)).not.toContain(id);

    const now = new Date("2026-12-13T10:00:00.000Z");
    const resolved = await resolveReviewItem(db(), {
      id,
      decision: "reject",
      notes: "not a duplicate after all",
      actor: "operator",
      now,
    });

    expect(resolved?.status).toBe("rejected");
    expect(resolved?.resolvedBy).toBe("operator");
    expect(resolved?.resolvedAt?.toISOString()).toBe(now.toISOString());
    expect(resolved?.notes).toBe("not a duplicate after all");

    // A second decision cannot overwrite the first, and an unknown id and a
    // resolved id answer the same null so existence cannot be probed.
    expect(
      await resolveReviewItem(db(), {
        id,
        decision: "approve",
        notes: null,
        actor: "someone-else",
        now,
      }),
    ).toBeNull();
    expect(
      await resolveReviewItem(db(), {
        id: randomUUID(),
        decision: "approve",
        notes: null,
        actor: "operator",
        now,
      }),
    ).toBeNull();
  });

  it("does not resolve a row that was never pending", async () => {
    const id = await insert("approved");

    expect(
      await resolveReviewItem(db(), {
        id,
        decision: "reject",
        notes: null,
        actor: "operator",
        now: new Date("2026-12-13T10:00:00.000Z"),
      }),
    ).toBeNull();
  });

  it("keeps existing notes when a decision brings none", async () => {
    const id = await insert("pending");

    const resolved = await resolveReviewItem(db(), {
      id,
      decision: "approve",
      notes: null,
      actor: "admin",
      now: new Date("2026-12-13T11:00:00.000Z"),
    });

    expect(resolved?.notes).toBe("created by a test");
    expect(resolved?.scholarshipSlug).toBeNull();
  });

  it("publishes a queued candidate when its row is approved", async () => {
    const suffix = randomUUID().slice(0, 8);
    const record = candidateRecord(suffix);
    const id = await insert("pending", queuedPayload(record));
    const now = new Date("2027-06-30T12:00:00.000Z");

    const resolved = await resolveReviewItem(db(), {
      id,
      decision: "approve",
      notes: "verified as a distinct award",
      actor: "operator",
      now,
    });

    expect(resolved?.status).toBe("approved");
    expect(resolved?.resolvedBy).toBe("operator");
    expect(resolved?.notes).toBe("verified as a distinct award");
    expect(resolved?.scholarshipSlug).toBe(`cr17-queued-publish-${suffix}`);

    const rows = await db()
      .select()
      .from(scholarships)
      .where(eq(scholarships.slug, resolved?.scholarshipSlug ?? ""));
    const published = rows[0];
    expect(published).toBeDefined();
    if (!published) return;
    createdScholarships.push(published.id);

    expect(published.title).toBe(record.title);
    expect(published.status).toBe("expected");
    expect(published.effort).toBeNull();
    expect(published.last_verified_at).toBe("2027-06-28");
    expect(published.value_text).toBeNull();
    expect(published.amount_min).toBe(1000);
    expect(published.confidence).toBe(0.8);
    expect(published.source_id).toBeNull();

    const cycles = await db()
      .select({ deadline: scholarshipCycles.deadline_at, status: scholarshipCycles.status })
      .from(scholarshipCycles)
      .where(eq(scholarshipCycles.scholarship_id, published.id));
    expect(cycles).toHaveLength(2);
    expect(cycles.map((cycle) => cycle.deadline).sort()).toEqual(["2027-01-15", "2028-01-15"]);

    const row = await db()
      .select({ scholarshipId: reviewQueue.scholarship_id })
      .from(reviewQueue)
      .where(eq(reviewQueue.id, id));
    expect(row[0]?.scholarshipId).toBe(published.id);
  });

  it("suffixes a colliding slug and refuses an already-published canonical URL", async () => {
    const suffix = randomUUID().slice(0, 8);
    const now = new Date("2027-06-30T12:00:00.000Z");

    const firstRecord = candidateRecord(suffix);
    const firstId = await insert("pending", queuedPayload(firstRecord));
    const first = await resolveReviewItem(db(), {
      id: firstId,
      decision: "approve",
      notes: null,
      actor: "operator",
      now,
    });
    const firstRows = await db()
      .select({ id: scholarships.id })
      .from(scholarships)
      .where(eq(scholarships.slug, first?.scholarshipSlug ?? ""));
    const firstRow = firstRows[0];
    expect(firstRow).toBeDefined();
    if (firstRow) createdScholarships.push(firstRow.id);

    // Same title at a fresh URL takes the -2 suffix.
    const secondRecord = candidateRecord(suffix);
    const secondRecordFreshUrl = {
      ...secondRecord,
      source_url: `https://example.org/cr17-queued-b-${suffix}`,
    };
    const secondId = await insert("pending", queuedPayload(secondRecordFreshUrl));
    const second = await resolveReviewItem(db(), {
      id: secondId,
      decision: "approve",
      notes: null,
      actor: "operator",
      now,
    });
    expect(second?.scholarshipSlug).toBe(`cr17-queued-publish-${suffix}-2`);
    const secondRows = await db()
      .select({ id: scholarships.id })
      .from(scholarships)
      .where(eq(scholarships.slug, second?.scholarshipSlug ?? ""));
    const secondRow = secondRows[0];
    expect(secondRow).toBeDefined();
    if (secondRow) createdScholarships.push(secondRow.id);

    // A third queued copy of the first URL must not publish twice.
    const duplicateId = await insert("pending", queuedPayload(firstRecord));
    await expect(
      resolveReviewItem(db(), {
        id: duplicateId,
        decision: "approve",
        notes: null,
        actor: "operator",
        now,
      }),
    ).rejects.toThrow(ReviewPublishError);
    const still = await db()
      .select({ status: reviewQueue.status, resolvedAt: reviewQueue.resolved_at })
      .from(reviewQueue)
      .where(eq(reviewQueue.id, duplicateId));
    expect(still[0]?.status).toBe("pending");
    expect(still[0]?.resolvedAt).toBeNull();
  });

  it("refuses an unreadable candidate payload and leaves the row pending", async () => {
    const id = await insert("pending", { candidate: { record: {} } });

    await expect(
      resolveReviewItem(db(), {
        id,
        decision: "approve",
        notes: null,
        actor: "operator",
        now: new Date("2027-06-30T12:00:00.000Z"),
      }),
    ).rejects.toThrow(/unreadable candidate payload/);

    const still = await db()
      .select({ status: reviewQueue.status, resolvedAt: reviewQueue.resolved_at })
      .from(reviewQueue)
      .where(eq(reviewQueue.id, id));
    expect(still[0]?.status).toBe("pending");
    expect(still[0]?.resolvedAt).toBeNull();
  });
});
