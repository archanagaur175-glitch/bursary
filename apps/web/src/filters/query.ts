/**
 * Reads and writes the signed-in applicant's saved filters.
 *
 * Every statement filters `user_id`, so an id from another account behaves like
 * an id that does not exist. A stored filter object is re-parsed against the
 * shared contract on the way out: an object written against an older contract
 * becomes `null` (unreadable) rather than crashing the page or, worse, being
 * applied as a filter the applicant never chose.
 *
 * The row keeps the column's default weekly frequency; the digest job that
 * consumes it is P4-T06, so no control pretends to schedule one.
 */
import { and, desc, eq, inArray } from "drizzle-orm";

import { alertDigests, savedFilters } from "@bursary/db";
import {
  digestPayloadSchema,
  savedFilterInputSchema,
  savedFilterSchema,
  scholarshipFilterSchema,
  type DigestSummary,
  type SavedFilter,
  type SavedFilterInput,
} from "@bursary/schema";

import type { ServerDatabase } from "../db/server";

type SavedFilterRow = typeof savedFilters.$inferSelect;

function toSavedFilter(row: SavedFilterRow): SavedFilter {
  const parsed = scholarshipFilterSchema.safeParse(row.query ?? {});

  return savedFilterSchema.parse({
    id: row.id,
    name: row.name,
    query: parsed.success ? parsed.data : null,
    alertsEnabled: row.alerts_enabled,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  });
}

/** The account's filters, newest first, capped so one page stays reasonable. */
export async function loadSavedFilters(db: ServerDatabase, userId: string): Promise<SavedFilter[]> {
  const rows = await db
    .select()
    .from(savedFilters)
    .where(eq(savedFilters.user_id, userId))
    .orderBy(desc(savedFilters.created_at))
    .limit(50);

  return rows.map(toSavedFilter);
}

export async function saveFilter(
  db: ServerDatabase,
  userId: string,
  input: SavedFilterInput,
): Promise<SavedFilter> {
  const parsed = savedFilterInputSchema.parse(input);

  const rows = await db
    .insert(savedFilters)
    .values({
      user_id: userId,
      name: parsed.name,
      // The page is display state, not part of what is saved (D032).
      query: { ...parsed.query, page: 1 },
    })
    .returning();

  const row = rows[0];
  if (!row) throw new Error("saved filter insert returned no row");
  return toSavedFilter(row);
}

/** One saved filter, or null when it is missing or belongs to another account. */
export async function loadSavedFilter(
  db: ServerDatabase,
  userId: string,
  id: string,
): Promise<SavedFilter | null> {
  const rows = await db
    .select()
    .from(savedFilters)
    .where(and(eq(savedFilters.id, id), eq(savedFilters.user_id, userId)))
    .limit(1);

  const row = rows[0];
  return row ? toSavedFilter(row) : null;
}

/** `null` means the filter is missing or belongs to another account. */
export async function setFilterAlerts(
  db: ServerDatabase,
  userId: string,
  id: string,
  alertsEnabled: boolean,
): Promise<SavedFilter | null> {
  const rows = await db
    .update(savedFilters)
    .set({ alerts_enabled: alertsEnabled, updated_at: new Date() })
    .where(and(eq(savedFilters.id, id), eq(savedFilters.user_id, userId)))
    .returning();

  const row = rows[0];
  return row ? toSavedFilter(row) : null;
}

/** `false` means the filter is missing or belongs to another account. */
export async function removeFilter(
  db: ServerDatabase,
  userId: string,
  id: string,
): Promise<boolean> {
  const rows = await db
    .delete(savedFilters)
    .where(and(eq(savedFilters.id, id), eq(savedFilters.user_id, userId)))
    .returning({ id: savedFilters.id });

  return rows.length > 0;
}

/** The latest sent digest per filter, for the "last digest" line. */
export async function latestDigests(
  db: ServerDatabase,
  userId: string,
  filterIds: readonly string[],
): Promise<Map<string, DigestSummary>> {
  const summaries = new Map<string, DigestSummary>();
  if (filterIds.length === 0) return summaries;

  const rows = await db
    .select({
      savedFilterId: alertDigests.saved_filter_id,
      periodEnd: alertDigests.period_end,
      sentAt: alertDigests.sent_at,
      payload: alertDigests.payload,
    })
    .from(alertDigests)
    .where(
      and(eq(alertDigests.user_id, userId), inArray(alertDigests.saved_filter_id, [...filterIds])),
    )
    .orderBy(desc(alertDigests.period_end));

  for (const row of rows) {
    if (!row.sentAt || summaries.has(row.savedFilterId)) continue;

    const payload = digestPayloadSchema.safeParse(row.payload);
    summaries.set(row.savedFilterId, {
      periodEnd: row.periodEnd,
      sentAt: row.sentAt.toISOString(),
      total: payload.success ? payload.data.total : null,
    });
  }

  return summaries;
}
