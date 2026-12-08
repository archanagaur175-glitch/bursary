/**
 * Status machine for a scholarship's deadline cycle.
 *
 * The rules are deliberately narrow: rollover only reacts to facts the stored
 * record already has (status, recurrence, a stated deadline). A passed deadline
 * closes the record and, when the recurrence allows it, drafts the *next* cycle
 * as `expected` with `projected = true`. The stated deadline on the record is
 * never overwritten with a projection, because a projection is not evidence.
 */
import { dateOnly } from "@bursary/schema";
import type { Recurrence, ScholarshipStatus } from "@bursary/schema";

export interface CycleDraft {
  cycle_label: string;
  opens_at: string | null;
  deadline_at: string | null;
  status: ScholarshipStatus;
  projected: boolean;
  source_url: string | null;
}

export interface RolloverInput {
  status: ScholarshipStatus;
  next_deadline: string | null;
  recurrence: Recurrence;
  source_url: string;
}

export interface RolloverOutcome {
  status: ScholarshipStatus;
  changed: boolean;
  reason: string | null;
  /** Cycles worth recording: the closed one and any projected successor. */
  cycles: CycleDraft[];
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Advance a calendar date by months, clamping to the target month's last day. */
export function addMonths(date: string, months: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new Error(`Expected an ISO date: ${date}`);

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const zeroBased = month - 1 + months;
  const targetYear = year + Math.floor(zeroBased / 12);
  const targetMonth = ((zeroBased % 12) + 12) % 12 + 1;
  const targetDay = Math.min(day, daysInMonth(targetYear, targetMonth));

  return `${targetYear}-${pad(targetMonth)}-${pad(targetDay)}`;
}

/** Next projected deadline after `today`, or null when the recurrence has none. */
export function projectDeadline(
  stated: string | null,
  recurrence: Recurrence,
  today: string,
): string | null {
  if (!stated || !dateOnly.safeParse(stated).success) return null;
  if (!dateOnly.safeParse(today).success) throw new Error(`Expected an ISO date: ${today}`);

  const stepMonths = recurrence === "annual" ? 12 : recurrence === "biannual" ? 6 : 0;
  if (stepMonths === 0) return null;

  let projected = addMonths(stated, stepMonths);
  // A stale witness may be several cycles behind; advance until the next one is
  // genuinely in the future. The bound keeps a nonsense date from looping.
  for (let guard = 0; projected <= today && guard < 120; guard += 1) {
    projected = addMonths(projected, stepMonths);
  }

  return projected > today ? projected : null;
}

/** Stable, human-readable label; unique per scholarship and cycle. */
export function cycleLabel(deadline: string | null, recurrence: Recurrence): string {
  if (recurrence === "rolling") return "rolling";
  if (!deadline) return `${recurrence} unknown`;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(deadline);
  const year = match?.[1] ?? deadline;
  const month = Number(match?.[2] ?? "1");

  if (recurrence === "annual") return `annual ${year}`;
  if (recurrence === "biannual") return `biannual ${year} H${month <= 6 ? 1 : 2}`;
  if (recurrence === "one_time") return `one-time ${deadline}`;
  return `cycle ${deadline}`;
}

function closedCycle(record: RolloverInput & { next_deadline: string }): CycleDraft {
  return {
    cycle_label: cycleLabel(record.next_deadline, record.recurrence),
    opens_at: null,
    deadline_at: record.next_deadline,
    status: "closed",
    projected: false,
    source_url: record.source_url,
  };
}

export function rolloverRecord(record: RolloverInput, today: string): RolloverOutcome {
  if (!dateOnly.safeParse(today).success) throw new Error(`Expected an ISO date: ${today}`);

  if (record.status === "unverified") {
    return { status: record.status, changed: false, reason: null, cycles: [] };
  }

  if (record.next_deadline === null) {
    if (record.recurrence === "rolling" && record.status !== "rolling") {
      return {
        status: "rolling",
        changed: true,
        reason: "A rolling award has no deadline",
        cycles: [],
      };
    }
    return { status: record.status, changed: false, reason: null, cycles: [] };
  }

  if (!dateOnly.safeParse(record.next_deadline).success) {
    return { status: record.status, changed: false, reason: null, cycles: [] };
  }

  const deadline = record.next_deadline;
  if (deadline >= today) {
    if (record.status === "closed" || record.status === "expected") {
      return {
        status: "active",
        changed: true,
        reason: "The stated deadline is still in the future",
        cycles: [],
      };
    }
    return { status: record.status, changed: false, reason: null, cycles: [] };
  }

  const cycles: CycleDraft[] = [closedCycle({ ...record, next_deadline: deadline })];
  const projected = projectDeadline(deadline, record.recurrence, today);

  if (!projected) {
    return {
      status: "closed",
      changed: record.status !== "closed",
      reason: "The stated deadline has passed",
      cycles,
    };
  }

  cycles.push({
    cycle_label: cycleLabel(projected, record.recurrence),
    opens_at: null,
    deadline_at: projected,
    status: "expected",
    projected: true,
    source_url: record.source_url,
  });

  return {
    status: "expected",
    changed: record.status !== "expected",
    reason: `The stated deadline has passed; next cycle projected for ${projected}`,
    cycles,
  };
}
