/**
 * Pure board arithmetic: which column an entry belongs to, the order inside it,
 * and where a keyboard move lands.
 *
 * Kept out of the components so the ordering rule is unit-tested rather than
 * observed in a browser: a column is nearest deadline first, an award with no
 * stated deadline last, and a tie is broken by title so the order never depends
 * on the order rows happened to arrive in.
 */
import { APPLICATION_STAGES, type ApplicationStage, type TrackerEntry } from "@bursary/schema";

export interface StageColumn {
  readonly stage: ApplicationStage;
  readonly entries: readonly TrackerEntry[];
}

function compareEntries(left: TrackerEntry, right: TrackerEntry): number {
  if (left.deadline !== right.deadline) {
    if (left.deadline === null) return 1;
    if (right.deadline === null) return -1;
    return left.deadline < right.deadline ? -1 : 1;
  }
  const byTitle = left.scholarshipTitle.localeCompare(right.scholarshipTitle);
  return byTitle !== 0 ? byTitle : left.scholarshipSlug.localeCompare(right.scholarshipSlug);
}

/** One column per stage, in pipeline order, each with its entries sorted. */
export function groupByStage(entries: readonly TrackerEntry[]): StageColumn[] {
  return APPLICATION_STAGES.map((stage) => ({
    stage,
    entries: entries.filter((entry) => entry.stage === stage).sort(compareEntries),
  }));
}

/** The stage one step left or right, clamped at either end of the pipeline. */
export function shiftStage(current: ApplicationStage, direction: -1 | 1): ApplicationStage {
  const index = APPLICATION_STAGES.indexOf(current);
  const next = Math.min(Math.max(index + direction, 0), APPLICATION_STAGES.length - 1);
  return APPLICATION_STAGES[next] ?? current;
}

/** True when a stage sits at one end of the pipeline, so a move cannot go further. */
export function isFinalStage(stage: ApplicationStage, direction: -1 | 1): boolean {
  return shiftStage(stage, direction) === stage;
}
