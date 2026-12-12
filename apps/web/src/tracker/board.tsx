"use client";

/**
 * The Kanban board and its two move paths.
 *
 * A pointer drags a card onto a column; a keyboard presses Move, walks the
 * columns with the arrow keys and drops with Enter or Space, with Escape to
 * cancel. Both end in one `PATCH` of the stage, and the board adopts the row the
 * server returned — a move that failed leaves the card where it was and says so.
 * Focus returns to the moved card's Move button, because a card that changes
 * column is a different element in the document.
 */
import { useEffect, useRef, useState } from "react";

import { APPLICATION_STAGES, type ApplicationStage, type TrackerEntry } from "@bursary/schema";

import { APPLICATION_STAGE_LABELS } from "../applications/stages";

import { moveStage } from "./actions";
import { groupByStage, isFinalStage, shiftStage } from "./columns";
import { MOVE_HINT_ID, TrackerCard } from "./tracker-card";

const HINT =
  "Lifts this application. Use the left and right arrow keys to choose a column, Enter to drop it, Escape to cancel.";

interface Lifted {
  readonly id: string;
  readonly stage: ApplicationStage;
}

export function Board({
  entries: initial,
  today,
}: {
  readonly entries: readonly TrackerEntry[];
  readonly today: string;
}) {
  const [entries, setEntries] = useState<TrackerEntry[]>([...initial]);
  const [lifted, setLifted] = useState<Lifted | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dropStage, setDropStage] = useState<ApplicationStage | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [error, setError] = useState<string | null>(null);
  const moveButtons = useRef(new Map<string, HTMLButtonElement>());
  const [focusId, setFocusId] = useState<string | null>(null);

  useEffect(() => {
    if (!focusId) return;
    moveButtons.current.get(focusId)?.focus();
    setFocusId(null);
  }, [focusId, entries]);

  const titleOf = (id: string) =>
    entries.find((entry) => entry.id === id)?.scholarshipTitle ?? "It";
  const stageOf = (id: string) => entries.find((entry) => entry.id === id)?.stage;

  async function commitMove(id: string, stage: ApplicationStage) {
    const current = entries.find((entry) => entry.id === id);
    if (!current) return;

    if (current.stage === stage) {
      setAnnouncement(
        `${current.scholarshipTitle} is already in ${APPLICATION_STAGE_LABELS[stage]}.`,
      );
      setFocusId(id);
      return;
    }

    setBusyId(id);
    setError(null);
    const result = await moveStage(id, stage);
    setBusyId(null);

    if (!result.ok) {
      setError(result.message);
      setAnnouncement(
        `${current.scholarshipTitle} stayed in ${APPLICATION_STAGE_LABELS[current.stage]}.`,
      );
      setFocusId(id);
      return;
    }

    setEntries((rows) =>
      rows.map((entry) => (entry.id === id ? { ...entry, ...result.data } : entry)),
    );
    setAnnouncement(`${current.scholarshipTitle} moved to ${APPLICATION_STAGE_LABELS[stage]}.`);
    setFocusId(id);
  }

  function lift(entry: TrackerEntry) {
    setError(null);
    setLifted({ id: entry.id, stage: entry.stage });
    setAnnouncement(
      `Lifted ${entry.scholarshipTitle} from ${APPLICATION_STAGE_LABELS[entry.stage]}. Use the arrow keys to choose a column, Enter to drop, Escape to cancel.`,
    );
  }

  useEffect(() => {
    if (!lifted) return;

    function onKey(event: KeyboardEvent) {
      if (!lifted) return;

      if (event.key === "Escape") {
        event.preventDefault();
        setLifted(null);
        setAnnouncement(
          `Move cancelled. ${titleOf(lifted.id)} stayed in ${APPLICATION_STAGE_LABELS[lifted.stage]}.`,
        );
        setFocusId(lifted.id);
        return;
      }

      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setLifted(null);
        void commitMove(lifted.id, lifted.stage);
        return;
      }

      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();

      const direction = event.key === "ArrowLeft" ? -1 : 1;
      if (isFinalStage(lifted.stage, direction)) {
        setAnnouncement(
          `Already at the ${direction === -1 ? "first" : "last"} column, ${APPLICATION_STAGE_LABELS[lifted.stage]}.`,
        );
        return;
      }

      const next = shiftStage(lifted.stage, direction);
      setLifted({ id: lifted.id, stage: next });
      setAnnouncement(
        `${titleOf(lifted.id)} is over ${APPLICATION_STAGE_LABELS[next]}. Enter to drop, Escape to cancel.`,
      );
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const columns = groupByStage(entries);

  return (
    <div>
      <p id={MOVE_HINT_ID} className="sr-only">
        {HINT}
      </p>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {error ? (
        <p
          role="alert"
          className="mb-3 rounded-sm border border-danger bg-surface p-3 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}

      <div className="flex gap-3 overflow-x-auto pb-2">
        {columns.map((column) => (
          <section
            key={column.stage}
            aria-labelledby={`column-${column.stage}`}
            onDragOver={(event) => {
              event.preventDefault();
              setDropStage(column.stage);
            }}
            onDragLeave={() => setDropStage((stage) => (stage === column.stage ? null : stage))}
            onDrop={(event) => {
              event.preventDefault();
              setDropStage(null);
              const id = event.dataTransfer.getData("text/plain");
              if (id && stageOf(id)) void commitMove(id, column.stage);
            }}
            className={`min-w-56 flex-1 rounded-md border p-2 ${
              dropStage === column.stage
                ? "border-accent bg-surface"
                : "border-transparent bg-surface-sunken"
            }`}
          >
            <h2
              id={`column-${column.stage}`}
              className="flex items-baseline justify-between gap-2 text-xs font-medium tracking-[0.12em] text-ink-muted uppercase"
            >
              {APPLICATION_STAGE_LABELS[column.stage]}
              <span aria-hidden="true">{column.entries.length}</span>
              <span className="sr-only">
                {column.entries.length === 1
                  ? "1 application"
                  : `${column.entries.length} applications`}
              </span>
            </h2>

            {column.entries.length === 0 ? (
              <p className="mt-3 text-xs text-ink-muted">Nothing here.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {column.entries.map((entry) => (
                  <li key={entry.id}>
                    <TrackerCard
                      entry={entry}
                      today={today}
                      lifted={lifted?.id === entry.id}
                      busy={busyId === entry.id}
                      onLift={lift}
                      onChange={(next) =>
                        setEntries((rows) => rows.map((row) => (row.id === next.id ? next : row)))
                      }
                      moveRef={(node) => {
                        if (node) moveButtons.current.set(entry.id, node);
                        else moveButtons.current.delete(entry.id);
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <p className="mt-3 text-xs text-ink-muted">
        {APPLICATION_STAGES.length} columns from Saved to Withdrawn. Drag a card, or press Move and
        use the arrow keys.
      </p>
    </div>
  );
}
