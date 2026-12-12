"use client";

/**
 * The checklist, notes and reminders behind one board card.
 *
 * Everything here is a real write to the applications API: a step added is
 * stored, a ticked step is stored, and a reminder keeps the instant it will
 * fire. A failed call keeps the previous list and says so — the panel never
 * shows a change the server did not confirm. Reminders are derived from the
 * saved deadline, so an award that states none is told plainly that there is
 * nothing to count down to.
 */
import { useId, useState, type FormEvent } from "react";

import {
  TRACKER_REMINDER_OFFSETS,
  type ApplicationNote,
  type ApplicationTask,
  type Reminder,
  type TrackerEntry,
  type TrackerReminderOffset,
} from "@bursary/schema";

import { reminderLeadLabel } from "../applications/reminder-time";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Input, Select, Textarea } from "../ui/field-controls";
import { formatDate } from "../search/labels";

import {
  addNote,
  addReminder,
  addTask,
  removeNote,
  removeReminder,
  removeTask,
  setTaskDone,
} from "./actions";

const FAILED = "The tracker could not complete that change.";

function reminderWhen(reminder: Reminder): string {
  const day = formatDate(reminder.sendAt.slice(0, 10));
  const time = reminder.sendAt.slice(11, 16);
  return `${day}, ${time} UTC`;
}

export function CardPanels({
  entry,
  onChange,
}: {
  readonly entry: TrackerEntry;
  readonly onChange: (entry: TrackerEntry) => void;
}) {
  const taskId = useId();
  const noteId = useId();
  const reminderId = useId();
  const [taskDraft, setTaskDraft] = useState("");
  const [noteDraft, setNoteDraft] = useState("");
  const [lead, setLead] = useState<TrackerReminderOffset>(TRACKER_REMINDER_OFFSETS[0]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const done = entry.tasks.filter((task) => task.done).length;

  function report(next: { readonly ok: boolean; readonly message?: string }, success: string) {
    if (next.ok) {
      setError(null);
      setMessage(success);
    } else {
      setMessage(null);
      setError(next.message ?? FAILED);
    }
  }

  async function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const label = taskDraft.trim();
    if (label.length === 0) {
      setError("Give the step a name first.");
      return;
    }

    setBusy(true);
    const result = await addTask(entry.id, label);
    setBusy(false);
    report(result, "Step added.");
    if (result.ok) {
      setTaskDraft("");
      onChange({ ...entry, tasks: [...entry.tasks, result.data] });
    }
  }

  async function toggleTask(task: ApplicationTask) {
    setBusy(true);
    const result = await setTaskDone(entry.id, task.id, !task.done);
    setBusy(false);
    report(result, result.ok && result.data.done ? "Step done." : "Step reopened.");
    if (result.ok) {
      onChange({
        ...entry,
        tasks: entry.tasks.map((row) => (row.id === result.data.id ? result.data : row)),
      });
    }
  }

  async function dropTask(task: ApplicationTask) {
    setBusy(true);
    const result = await removeTask(entry.id, task.id);
    setBusy(false);
    report(result, "Step removed.");
    if (result.ok) onChange({ ...entry, tasks: entry.tasks.filter((row) => row.id !== task.id) });
  }

  async function submitNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = noteDraft.trim();
    if (body.length === 0) {
      setError("Write the note first.");
      return;
    }

    setBusy(true);
    const result = await addNote(entry.id, body);
    setBusy(false);
    report(result, "Note saved.");
    if (result.ok) {
      setNoteDraft("");
      onChange({ ...entry, notes: [result.data, ...entry.notes] });
    }
  }

  async function dropNote(note: ApplicationNote) {
    setBusy(true);
    const result = await removeNote(entry.id, note.id);
    setBusy(false);
    report(result, "Note removed.");
    if (result.ok) onChange({ ...entry, notes: entry.notes.filter((row) => row.id !== note.id) });
  }

  async function scheduleReminder() {
    setBusy(true);
    const result = await addReminder(entry.id, lead);
    setBusy(false);

    if (!result.ok) {
      setMessage(null);
      setError(result.message);
      return;
    }

    setError(null);
    setMessage(`Reminder saved for ${reminderWhen(result.data)}.`);
    const exists = entry.reminders.some((row) => row.id === result.data.id);
    onChange({
      ...entry,
      reminders: exists
        ? entry.reminders
        : [...entry.reminders, result.data].sort((a, b) => a.sendAt.localeCompare(b.sendAt)),
    });
  }

  async function dropReminder(reminder: Reminder) {
    setBusy(true);
    const result = await removeReminder(entry.id, reminder.id);
    setBusy(false);
    report(result, "Reminder cancelled.");
    if (result.ok) {
      onChange({ ...entry, reminders: entry.reminders.filter((row) => row.id !== reminder.id) });
    }
  }

  return (
    <div className="mt-3 space-y-5 border-t border-line pt-3">
      {message ? (
        <p role="status" className="text-sm text-ink">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}

      <section aria-label={`Checklist for ${entry.scholarshipTitle}`}>
        <h3 className="text-xs font-medium tracking-[0.12em] text-ink-muted uppercase">
          Checklist · {done} of {entry.tasks.length} done
        </h3>
        {entry.tasks.length === 0 ? (
          <p className="mt-1 text-sm text-ink-muted">No steps yet.</p>
        ) : (
          <ul className="mt-2 space-y-1">
            {entry.tasks.map((task) => (
              <li key={task.id} className="flex items-start justify-between gap-2">
                <Checkbox
                  id={`${taskId}-${task.id}`}
                  checked={task.done}
                  disabled={busy}
                  label={task.label}
                  labelClassName={task.done ? "text-ink-muted line-through" : undefined}
                  onChange={() => void toggleTask(task)}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busy}
                  aria-label={`Remove step ${task.label}`}
                  onClick={() => void dropTask(task)}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
        <form className="mt-2 flex gap-2" onSubmit={submitTask}>
          <label htmlFor={taskId} className="sr-only">
            New checklist step
          </label>
          <Input
            id={taskId}
            value={taskDraft}
            maxLength={300}
            placeholder="Add a step, e.g. ask a referee"
            disabled={busy}
            onChange={(event) => setTaskDraft(event.target.value)}
          />
          <Button type="submit" variant="secondary" size="sm" disabled={busy}>
            Add step
          </Button>
        </form>
      </section>

      <section aria-label={`Notes for ${entry.scholarshipTitle}`}>
        <h3 className="text-xs font-medium tracking-[0.12em] text-ink-muted uppercase">Notes</h3>
        {entry.notes.length === 0 ? (
          <p className="mt-1 text-sm text-ink-muted">No notes yet.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {entry.notes.map((note) => (
              <li key={note.id} className="rounded-sm bg-surface-sunken p-2 text-sm text-ink">
                <p className="whitespace-pre-wrap">{note.body}</p>
                <div className="mt-1 flex items-center justify-between gap-2 text-xs text-ink-muted">
                  <span>Saved {formatDate(note.createdAt.slice(0, 10))}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    aria-label="Remove this note"
                    onClick={() => void dropNote(note)}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <form className="mt-2 space-y-2" onSubmit={submitNote}>
          <label htmlFor={noteId} className="sr-only">
            New note
          </label>
          <Textarea
            id={noteId}
            value={noteDraft}
            maxLength={4000}
            placeholder="Anything the provider said, or a reference number to keep."
            disabled={busy}
            onChange={(event) => setNoteDraft(event.target.value)}
          />
          <Button type="submit" variant="secondary" size="sm" disabled={busy}>
            Save note
          </Button>
        </form>
      </section>

      <section aria-label={`Reminders for ${entry.scholarshipTitle}`}>
        <h3 className="text-xs font-medium tracking-[0.12em] text-ink-muted uppercase">
          Reminders
        </h3>
        {entry.deadline === null ? (
          <p className="mt-1 text-sm text-ink-muted">
            This award states no deadline, so a reminder has nothing to count down to.
          </p>
        ) : (
          <>
            {entry.reminders.length === 0 ? (
              <p className="mt-1 text-sm text-ink-muted">No reminders yet.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm text-ink">
                {entry.reminders.map((reminder) => (
                  <li key={reminder.id} className="flex items-center justify-between gap-2">
                    <span>{reminderWhen(reminder)}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      aria-label={`Cancel the reminder for ${reminderWhen(reminder)}`}
                      onClick={() => void dropReminder(reminder)}
                    >
                      Cancel
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2 flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor={reminderId} className="block text-xs font-medium text-ink-muted">
                  Add a reminder
                </label>
                <Select
                  id={reminderId}
                  className="mt-1 w-44"
                  value={lead}
                  disabled={busy}
                  onChange={(event) =>
                    setLead(Number(event.target.value) as (typeof TRACKER_REMINDER_OFFSETS)[number])
                  }
                >
                  {TRACKER_REMINDER_OFFSETS.map((days) => (
                    <option key={days} value={days}>
                      {reminderLeadLabel(days)} the deadline
                    </option>
                  ))}
                </Select>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => void scheduleReminder()}
              >
                Add reminder
              </Button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
