import Link from "next/link";

import type { TrackerEntry } from "@bursary/schema";

import { APPLICATION_STAGE_LABELS } from "../applications/stages";
import { deadlineUrgency } from "../scholarship/deadline";
import { Badge } from "../ui/badge";

import { groupByStage } from "./columns";

/**
 * The same rows as a table, for a reader who wants to scan deadlines rather
 * than look at columns. It reads the same `groupByStage` order, so switching
 * views never reshuffles an application the reader just found.
 */
export function TrackerList({
  entries,
  today,
}: {
  readonly entries: readonly TrackerEntry[];
  readonly today: string;
}) {
  const rows = groupByStage(entries).flatMap((column) => column.entries);

  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-3xl border-collapse text-left text-sm">
        <caption className="sr-only">Your applications, one row each</caption>
        <thead>
          <tr className="border-b border-line text-xs tracking-[0.12em] text-ink-muted uppercase">
            <th scope="col" className="py-2 pr-3 font-medium">
              Award
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Stage
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Deadline
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Checklist
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Notes
            </th>
            <th scope="col" className="py-2 font-medium">
              Reminders
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((entry) => {
            const urgency = deadlineUrgency(entry.deadline, today);
            const done = entry.tasks.filter((task) => task.done).length;

            return (
              <tr key={entry.id} className="border-b border-line align-top">
                <th scope="row" className="py-3 pr-3 font-medium">
                  <Link href={`/s/${entry.scholarshipSlug}`} className="text-accent">
                    {entry.scholarshipTitle}
                  </Link>
                </th>
                <td className="py-3 pr-3 text-ink">{APPLICATION_STAGE_LABELS[entry.stage]}</td>
                <td className="py-3 pr-3">
                  {urgency ? (
                    <Badge tone={urgency.tone}>{urgency.label}</Badge>
                  ) : (
                    <span className="text-ink-muted">Not stated</span>
                  )}
                </td>
                <td className="py-3 pr-3 text-ink">
                  {done} of {entry.tasks.length}
                </td>
                <td className="py-3 pr-3 text-ink">{entry.notes.length}</td>
                <td className="py-3 text-ink">{entry.reminders.length}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
