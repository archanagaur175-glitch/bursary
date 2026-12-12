import type { ScholarshipFilter } from "@bursary/schema";

import { CountTicker } from "./count-ticker";
import { ResultControls } from "./result-controls";

/**
 * The visible result count and the two display choices. The count is the same
 * ticker the page used before, so a filter change eases to its new value. Sort
 * and page size live beside it rather than in the rail, because neither is a
 * filter (D029).
 */
export function ResultsHeader({
  filter,
  total,
}: {
  readonly filter: ScholarshipFilter;
  readonly total: number;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
      <p className="text-sm text-ink-muted">
        <CountTicker value={total} />
      </p>
      <ResultControls filter={filter} />
    </div>
  );
}
