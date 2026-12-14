/**
 * Rollover over the live catalogue.
 *
 * Every non-deleted scholarship is passed through the pure status machine. A
 * changed status updates the row; every drafted cycle is inserted idempotently
 * on `(scholarship_id, cycle_label)`, so a daily job records the cycle once.
 * The stated deadline is never rewritten (D020).
 */
import { eq, isNull } from "drizzle-orm";

import { scholarshipCycles, scholarships } from "@bursary/db";

import { rolloverRecord } from "../rollover/status.js";
import type { PipelineDatabase } from "./types.js";

export interface RolloverWriteResult {
  changes: number;
  cycles: number;
}

export async function rolloverCatalogue(
  db: PipelineDatabase,
  today: string,
  now: Date,
): Promise<RolloverWriteResult> {
  const rows = await db
    .select({
      id: scholarships.id,
      status: scholarships.status,
      next_deadline: scholarships.next_deadline,
      recurrence: scholarships.recurrence,
      source_url: scholarships.source_url,
    })
    .from(scholarships)
    .where(isNull(scholarships.deleted_at));

  let changes = 0;
  let cycles = 0;

  for (const row of rows) {
    const outcome = rolloverRecord(row, today);

    if (outcome.changed) {
      await db
        .update(scholarships)
        .set({ status: outcome.status, updated_at: now })
        .where(eq(scholarships.id, row.id));
      changes += 1;
    }

    if (outcome.cycles.length > 0) {
      const inserted = await db
        .insert(scholarshipCycles)
        .values(
          outcome.cycles.map((cycle) => ({
            scholarship_id: row.id,
            cycle_label: cycle.cycle_label,
            opens_at: cycle.opens_at,
            deadline_at: cycle.deadline_at,
            status: cycle.status,
            projected: cycle.projected,
            source_url: cycle.source_url,
          })),
        )
        .onConflictDoNothing()
        .returning({ id: scholarshipCycles.id });
      cycles += inserted.length;
    }
  }

  return { changes, cycles };
}
