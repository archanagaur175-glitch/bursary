"use client";

/**
 * The tracker's delivery and export controls.
 *
 * Reminders are stored as rows; this panel is where they finally leave the
 * database. The scheduled job arrives with Phase 4, so the button runs the same
 * path for the signed-in account and the status line is the server's answer,
 * never an optimistic claim. The calendar download repeats only stated
 * deadlines.
 */
import { useState } from "react";

import { deliverRemindersAction } from "../alerts/actions";
import { Button } from "../ui/button";

const UNREACHABLE = "We could not reach the reminder job just now. Try again in a moment.";

export function ReminderTools({ due }: { readonly due: number }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function deliver() {
    setBusy(true);
    setError(null);
    try {
      const result = await deliverRemindersAction();
      if (result.ok) setMessage(result.message);
      else setError(result.message);
    } catch {
      setError(UNREACHABLE);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-label="Reminders and calendar"
      className="mt-6 rounded-md border border-line bg-surface p-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm text-ink-muted">
          {due === 0
            ? "No reminders are due right now."
            : due === 1
              ? "One reminder is due now."
              : `${due} reminders are due now.`}{" "}
          Until the scheduled job lands, delivery runs when you ask.
        </p>
        <Button variant="secondary" size="sm" disabled={busy} onClick={deliver}>
          {busy ? "Sending…" : "Send due reminders"}
        </Button>
        <a
          href="/tracker/calendar.ics"
          download
          className="inline-flex h-8 items-center justify-center rounded-sm border border-line-strong bg-surface px-3 text-sm font-medium text-ink no-underline hover:bg-surface-sunken"
        >
          Download calendar (.ics)
        </a>
      </div>

      <p role="status" className="mt-2 min-h-5 text-sm text-ink-muted">
        {message ?? ""}
      </p>
      <p role="alert" className="min-h-5 text-sm text-danger">
        {error ?? ""}
      </p>
    </section>
  );
}
