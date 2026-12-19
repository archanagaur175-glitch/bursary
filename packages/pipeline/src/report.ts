/**
 * Dataset reporting.
 *
 * The report operates on an already-validated seed dataset. It never fetches
 * anything, so it is safe to run while the sourcing sources are still awaiting
 * sign-off, and it cannot invent records.
 */
import type { AwardType, EducationLevel, EffortLevel } from "@bursary/schema";
import { AWARD_TYPES, EDUCATION_LEVELS, EFFORT_LEVELS, type SeedScholarship } from "@bursary/schema";

export interface DatasetSummary {
  total: number;
  byLevel: Record<EducationLevel, number>;
  byAwardType: Record<AwardType, number>;
  byEffort: Record<EffortLevel, number>;
  unknownEffort: number;
  byCurrency: Record<string, number>;
  withAmount: number;
  withDeadline: number;
  withCurrency: number;
  closed: number;
}

function zeroed<T extends string>(keys: readonly T[]): Record<T, number> {
  return Object.fromEntries(keys.map((key) => [key, 0])) as Record<T, number>;
}

/** Count the facets the UI exposes without opening a database connection. */
export function summarizeDataset(records: readonly SeedScholarship[]): DatasetSummary {
  const summary: DatasetSummary = {
    total: records.length,
    byLevel: zeroed(EDUCATION_LEVELS),
    byAwardType: zeroed(AWARD_TYPES),
    byEffort: zeroed(EFFORT_LEVELS),
    unknownEffort: 0,
    byCurrency: {},
    withAmount: 0,
    withDeadline: 0,
    withCurrency: 0,
    closed: 0,
  };

  for (const record of records) {
    for (const level of record.eligibility.levels) summary.byLevel[level] += 1;
    summary.byAwardType[record.award_type] += 1;
    if (record.effort === null) summary.unknownEffort += 1;
    else summary.byEffort[record.effort] += 1;

    if (record.currency) {
      summary.withCurrency += 1;
      summary.byCurrency[record.currency] = (summary.byCurrency[record.currency] ?? 0) + 1;
    }
    if (record.amount_min !== null || record.amount_max !== null) summary.withAmount += 1;
    if (record.next_deadline !== null) summary.withDeadline += 1;
    if (record.status === "closed") summary.closed += 1;
  }

  return summary;
}

function percentage(part: number, total: number): string {
  if (total === 0) return "0%";
  return `${Math.round((part / total) * 100)}%`;
}

/** Render a compact, human-readable report. */
export function formatSummary(summary: DatasetSummary): string {
  const lines: string[] = [];
  lines.push(`Verified seed dataset: ${summary.total} records`);
  lines.push("");

  const sections: Array<[string, Record<string, number>]> = [
    ["Level", summary.byLevel],
    ["Award type", summary.byAwardType],
    ["Effort", summary.byEffort],
    ["Currency", summary.byCurrency],
  ];

  for (const [title, counts] of sections) {
    const entries = Object.entries(counts).filter(([, count]) => count > 0);
    if (entries.length === 0) continue;
    lines.push(`${title}:`);
    for (const [key, count] of entries.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
      lines.push(`  ${key.padEnd(16)} ${String(count).padStart(3)}  ${percentage(count, summary.total)}`);
    }
    lines.push("");
  }

  lines.push("Completeness:");
  lines.push(
    `  amount           ${String(summary.withAmount).padStart(3)}  ${percentage(summary.withAmount, summary.total)}`,
  );
  lines.push(
    `  currency         ${String(summary.withCurrency).padStart(3)}  ${percentage(summary.withCurrency, summary.total)}`,
  );
  lines.push(
    `  deadline         ${String(summary.withDeadline).padStart(3)}  ${percentage(summary.withDeadline, summary.total)}`,
  );
  lines.push(
    `  effort unknown   ${String(summary.unknownEffort).padStart(3)}  ${percentage(summary.unknownEffort, summary.total)}`,
  );
  lines.push(`  closed           ${String(summary.closed).padStart(3)}`);

  return lines.join("\n");
}
