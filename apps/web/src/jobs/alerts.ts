/**
 * The scheduled alerts run: due reminders plus weekly digests.
 *
 * Reminders are delivered unscoped (the account id is omitted on purpose) and
 * each enabled saved filter is considered against its last sent period. A
 * failed transport leaves the reminder scheduled and releases the digest's
 * period row so the next daily run can retry without duplicating a sent one.
 */
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";

import { alertDigests, savedFilters, user } from "@bursary/db";

import { nextDigestPeriod } from "../alerts/digest";
import { deliverDueReminders, type DeliverRemindersResult } from "../alerts/reminders";
import { sendDigest } from "../alerts/send";
import type { ServerDatabase } from "../db/server";
import { toSavedFilter } from "../filters/query";
import type { Mailer } from "../mail/mailer";
import { digestDue } from "./digest-due";

export interface AlertsJobOptions {
  readonly now: Date;
  readonly origin: string;
  /** Optional scope for tests; the scheduled run reads every enabled filter. */
  readonly filterIds?: readonly string[];
}

export interface DigestJobResult {
  readonly filters: number;
  readonly sent: number;
  readonly skipped: number;
  readonly failed: number;
}

export interface AlertsJobResult {
  readonly reminders: DeliverRemindersResult;
  readonly digests: DigestJobResult;
}

export async function deliverDigests(
  db: ServerDatabase,
  mailer: Mailer,
  options: AlertsJobOptions,
): Promise<DigestJobResult> {
  if (options.filterIds && options.filterIds.length === 0) {
    return { filters: 0, sent: 0, skipped: 0, failed: 0 };
  }

  const rows = await db
    .select({
      id: savedFilters.id,
      userId: savedFilters.user_id,
      name: savedFilters.name,
      query: savedFilters.query,
      alertsEnabled: savedFilters.alerts_enabled,
      frequency: savedFilters.frequency,
      createdAt: savedFilters.created_at,
      updatedAt: savedFilters.updated_at,
      email: user.email,
    })
    .from(savedFilters)
    .innerJoin(user, eq(user.id, savedFilters.user_id))
    .where(
      and(
        eq(savedFilters.alerts_enabled, true),
        options.filterIds ? inArray(savedFilters.id, [...options.filterIds]) : undefined,
      ),
    );

  if (rows.length === 0) {
    return { filters: 0, sent: 0, skipped: 0, failed: 0 };
  }

  const latest = await db
    .selectDistinctOn([alertDigests.saved_filter_id], {
      filterId: alertDigests.saved_filter_id,
      periodEnd: alertDigests.period_end,
    })
    .from(alertDigests)
    .where(
      and(
        isNotNull(alertDigests.sent_at),
        inArray(
          alertDigests.saved_filter_id,
          rows.map((row) => row.id),
        ),
      ),
    )
    .orderBy(alertDigests.saved_filter_id, desc(alertDigests.period_end));

  const lastEndByFilter = new Map<string, string>();
  for (const row of latest) lastEndByFilter.set(row.filterId, row.periodEnd);

  const today = options.now.toISOString().slice(0, 10);
  let sent = 0;
  let skipped = 0;
  let failed = 0;

  for (const row of rows) {
    const lastEnd = lastEndByFilter.get(row.id) ?? null;
    if (!digestDue(lastEnd, today, row.frequency)) {
      skipped += 1;
      continue;
    }

    const period = nextDigestPeriod(lastEnd, today);
    if (period === null) {
      skipped += 1;
      continue;
    }

    const filter = toSavedFilter({
      id: row.id,
      user_id: row.userId,
      name: row.name,
      query: row.query,
      alerts_enabled: row.alertsEnabled,
      frequency: row.frequency,
      created_at: row.createdAt,
      updated_at: row.updatedAt,
    });

    try {
      const result = await sendDigest({
        db,
        userId: row.userId,
        recipient: row.email,
        filter,
        period,
        mailer,
        origin: options.origin,
      });
      if (result.status === "sent") sent += 1;
      else skipped += 1;
    } catch (error) {
      failed += 1;
      // Name only: a driver or vendor message can carry configuration.
      console.error("digest delivery failed:", error instanceof Error ? error.name : "unknown");
    }
  }

  return { filters: rows.length, sent, skipped, failed };
}

export async function runAlertsJob(
  db: ServerDatabase,
  mailer: Mailer,
  options: AlertsJobOptions,
): Promise<AlertsJobResult> {
  const reminders = await deliverDueReminders(db, mailer, {
    now: options.now,
    origin: options.origin,
  });
  const digests = await deliverDigests(db, mailer, options);
  return { reminders, digests };
}
