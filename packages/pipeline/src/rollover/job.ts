/**
 * Rollover job over a validated seed dataset.
 *
 * Pure and offline: it takes records and a date, returns new records plus the
 * cycles worth writing. Nothing is fetched and nothing is persisted here, so
 * the job can run before the database writer exists.
 */
import type { ScholarshipStatus, SeedScholarship } from "@bursary/schema";

import { rolloverRecord, type CycleDraft } from "./status.js";

export interface ScholarshipCycleDraft extends CycleDraft {
  scholarship_slug: string;
}

export interface RolloverChange {
  slug: string;
  title: string;
  from: ScholarshipStatus;
  to: ScholarshipStatus;
  reason: string;
  projected_deadline: string | null;
}

export interface RolloverSummary {
  total: number;
  unchanged: number;
  activated: number;
  closed: number;
  projected: number;
  unverified: number;
  cycles: number;
}

export interface RolloverResult {
  records: SeedScholarship[];
  changes: RolloverChange[];
  cycles: ScholarshipCycleDraft[];
  summary: RolloverSummary;
}

export interface RolloverOptions {
  /** ISO date the job treats as today. */
  today: string;
}

export function rolloverDataset(
  records: readonly SeedScholarship[],
  options: RolloverOptions,
): RolloverResult {
  const summary: RolloverSummary = {
    total: records.length,
    unchanged: 0,
    activated: 0,
    closed: 0,
    projected: 0,
    unverified: 0,
    cycles: 0,
  };

  const changes: RolloverChange[] = [];
  const cycles: ScholarshipCycleDraft[] = [];

  const updated = records.map((record) => {
    if (record.status === "unverified") {
      summary.unverified += 1;
      return record;
    }

    const outcome = rolloverRecord(record, options.today);
    for (const cycle of outcome.cycles) {
      cycles.push({ scholarship_slug: record.slug, ...cycle });
    }

    if (!outcome.changed) {
      summary.unchanged += 1;
      return record;
    }

    const projected = outcome.cycles.find((cycle) => cycle.projected)?.deadline_at ?? null;
    const next = { ...record, status: outcome.status };

    if (outcome.status === "active") summary.activated += 1;
    else if (outcome.status === "closed") summary.closed += 1;
    else if (outcome.status === "expected") summary.projected += 1;

    changes.push({
      slug: record.slug,
      title: record.title,
      from: record.status,
      to: outcome.status,
      reason: outcome.reason ?? "Status updated",
      projected_deadline: projected,
    });

    return next;
  });

  summary.cycles = cycles.length;
  return { records: updated, changes, cycles, summary };
}

export function formatRolloverReport(result: RolloverResult, today: string): string {
  const { summary } = result;
  const lines: string[] = [
    `Rollover as of ${today}: ${summary.total} records`,
    "",
    `  unchanged   ${String(summary.unchanged).padStart(3)}`,
    `  activated   ${String(summary.activated).padStart(3)}`,
    `  closed      ${String(summary.closed).padStart(3)}`,
    `  projected   ${String(summary.projected).padStart(3)}`,
    `  unverified  ${String(summary.unverified).padStart(3)}`,
    "",
    `Cycles to record: ${summary.cycles}`,
  ];

  if (result.changes.length > 0) {
    lines.push("", "Changes:");
    for (const change of result.changes) {
      const deadline = change.projected_deadline ? ` → ${change.projected_deadline}` : "";
      lines.push(`  ${change.slug}  ${change.from} → ${change.to}${deadline}`);
      lines.push(`    ${change.reason}`);
    }
  }

  return lines.join("\n");
}
