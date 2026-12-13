"use client";

/**
 * One board card: the award, its deadline, how much of the checklist is done,
 * and the panels behind a disclosure.
 *
 * The card is draggable for a pointer, and its Move button lifts it for a
 * keyboard; both routes end in the same stage write. A lifted card is marked
 * with a ring, so the keyboard user can see which card the arrow keys are
 * moving before Enter drops it.
 */
import { useId } from "react";

import Link from "next/link";

import type { TrackerEntry } from "@bursary/schema";

import { APPLICATION_STAGE_LABELS } from "../applications/stages";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { deadlineUrgency } from "../scholarship/deadline";

import { CardPanels } from "./card-panels";

export const MOVE_HINT_ID = "tracker-move-hint";

export function TrackerCard({
  entry,
  today,
  lifted,
  busy,
  onLift,
  onChange,
  moveRef,
}: {
  readonly entry: TrackerEntry;
  readonly today: string;
  readonly lifted: boolean;
  readonly busy: boolean;
  readonly onLift: (entry: TrackerEntry) => void;
  readonly onChange: (entry: TrackerEntry) => void;
  readonly moveRef: (node: HTMLButtonElement | null) => void;
}) {
  const titleId = useId();
  const urgency = deadlineUrgency(entry.deadline, today);
  const done = entry.tasks.filter((task) => task.done).length;

  return (
    <article
      draggable
      aria-labelledby={titleId}
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", entry.id);
        event.dataTransfer.effectAllowed = "move";
      }}
      className={`rounded-md border bg-surface p-3 ${
        lifted ? "border-accent ring-2 ring-accent" : "border-line"
      }`}
    >
      <h3 id={titleId} className="text-sm leading-snug font-semibold">
        <Link href={`/s/${entry.scholarshipSlug}`} className="text-ink">
          {entry.scholarshipTitle}
        </Link>
      </h3>

      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
        <span>{APPLICATION_STAGE_LABELS[entry.stage]}</span>
        {urgency ? (
          <Badge tone={urgency.tone}>{urgency.label}</Badge>
        ) : (
          <span>Deadline not stated</span>
        )}
      </p>

      <p className="mt-1 text-xs text-ink-muted">
        Checklist {done} of {entry.tasks.length} done
        {entry.reminders.length > 0
          ? ` · ${entry.reminders.length} ${entry.reminders.length === 1 ? "reminder" : "reminders"}`
          : ""}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button
          ref={moveRef}
          variant="secondary"
          size="sm"
          disabled={busy}
          aria-describedby={MOVE_HINT_ID}
          onClick={() => onLift(entry)}
        >
          Move
        </Button>
        <details className="w-full">
          <summary className="inline-flex cursor-pointer items-center rounded-sm px-1 py-1 text-sm font-medium text-accent">
            Checklist, notes and reminders
          </summary>
          <CardPanels entry={entry} onChange={onChange} />
        </details>
      </div>
    </article>
  );
}
