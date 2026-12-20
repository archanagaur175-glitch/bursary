/** Human-readable report for the scheduled pipeline job. */
import type { PipelineJobResult } from "./types.js";

export function formatJobReport(result: PipelineJobResult): string {
  const s = result.summary;
  const lines = [
    `Pipeline job as of ${result.asOf}`,
    `Sources:    ${s.sources} registered, ${s.sourcesSelected} selected`,
    `Documents:  crawled ${s.crawled} (parsed ${s.parsed}, unchanged ${s.unchanged}, skipped ${s.skipped}, failed ${s.failed})`,
    `Candidates: ${s.candidates} (accepted ${s.accepted}, duplicate ${s.duplicates}, review ${s.reviews}, rejected ${s.rejected})`,
    `Review queue items added: ${s.reviewItems}`,
    `Cycles recorded: ${s.cycles + s.rolloverCycles} (new awards ${s.cycles}, rollover ${s.rolloverCycles})`,
    `Rollover:   ${s.rolloverChanges} status change(s)`,
  ];
  if (result.shard) lines.splice(1, 0, `Shard:      ${result.shard.index}/${result.shard.count}`);

  if (result.documents.length > 0) {
    lines.push("", "Documents:");
    for (const document of result.documents) {
      const status = document.status === null ? "" : ` HTTP ${document.status}`;
      lines.push(`  ${document.outcome.padEnd(9)} ${document.source}${status}`);
      if (document.error) lines.push(`            ${document.error}`);
    }
  }

  return lines.join("\n");
}
