"use client";

/**
 * The save/stage/remove control on the detail surface.
 *
 * The server renders the first state, so a saved award never flashes an empty
 * Save button. Every change then goes through the applications API — the same
 * endpoint a future tracker screen uses — and a confirmed response becomes the
 * new local state. A failure keeps the previous state and says so; it never
 * pretends the write happened.
 */
import { useId, useState, useTransition } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  APPLICATION_STAGES,
  applicationSchema,
  type Application,
  type ApplicationStage,
} from "@bursary/schema";

import { Button } from "../ui/button";
import { Select } from "../ui/field-controls";

import type { ApplicationState } from "./state";
import { APPLICATION_STAGE_LABELS } from "./stages";

const SAVE_FAILED = "We could not save this award just now. Try again in a moment.";
const STAGE_FAILED = "We could not change the stage just now. Try again in a moment.";
const REMOVE_FAILED = "We could not remove this award just now. Try again in a moment.";
const SESSION_ENDED = "Your session has ended. Sign in again to use the tracker.";

/** The API always answers `{ application }`; anything else is a failed write. */
function readApplication(body: unknown): Application | null {
  if (typeof body !== "object" || body === null || !("application" in body)) return null;
  const parsed = applicationSchema.safeParse((body as { application: unknown }).application);
  return parsed.success ? parsed.data : null;
}

export function ApplicationControl({
  slug,
  state,
}: {
  readonly slug: string;
  readonly state: ApplicationState;
}) {
  const router = useRouter();
  const stageId = useId();
  const [current, setCurrent] = useState<ApplicationState>(state);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const refresh = () => startTransition(() => router.refresh());

  async function send(
    path: string,
    init: RequestInit,
    failure: string,
  ): Promise<Application | null> {
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(path, {
        ...init,
        headers: { "Content-Type": "application/json" },
      });

      if (response.status === 401) {
        setError(SESSION_ENDED);
        return null;
      }
      if (!response.ok) {
        setError(failure);
        return null;
      }

      return readApplication(await response.json());
    } catch {
      setError(failure);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    const application = await send(
      "/api/applications",
      { method: "POST", body: JSON.stringify({ scholarshipSlug: slug }) },
      SAVE_FAILED,
    );
    if (!application) return;

    setCurrent({ status: "saved", application });
    setMessage("Saved to your tracker.");
    refresh();
  }

  async function changeStage(stage: ApplicationStage) {
    if (current.status !== "saved" || stage === current.application.stage) return;

    const application = await send(
      `/api/applications/${current.application.id}`,
      { method: "PATCH", body: JSON.stringify({ stage }) },
      STAGE_FAILED,
    );
    if (!application) return;

    setCurrent({ status: "saved", application });
    setMessage(`Stage set to ${APPLICATION_STAGE_LABELS[stage]}.`);
    refresh();
  }

  async function remove() {
    if (current.status !== "saved") return;

    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch(`/api/applications/${current.application.id}`, {
        method: "DELETE",
      });

      if (response.status === 401) {
        setError(SESSION_ENDED);
        return;
      }
      if (!response.ok) {
        setError(REMOVE_FAILED);
        return;
      }

      setCurrent({ status: "none" });
      setMessage("Removed from your tracker.");
      refresh();
    } catch {
      setError(REMOVE_FAILED);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Your tracker" className="rounded-md border border-line bg-surface p-4">
      {current.status === "signed-out" ? (
        <p className="text-sm text-ink">
          <Link href="/sign-in" className="font-medium text-accent">
            Sign in to save this award
          </Link>{" "}
          and keep its deadline and progress in one place.
        </p>
      ) : null}

      {current.status === "unavailable" ? (
        <p className="text-sm text-ink-muted">
          Your tracker could not be read just now. Reload the page to try again.
        </p>
      ) : null}

      {current.status === "none" ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-ink">Keep this award and its deadline in your tracker.</p>
          <Button type="button" size="sm" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save to tracker"}
          </Button>
        </div>
      ) : null}

      {current.status === "saved" ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-56">
            <label
              htmlFor={stageId}
              className="block text-xs font-medium tracking-[0.12em] text-ink-muted uppercase"
            >
              Application stage
            </label>
            <Select
              id={stageId}
              className="mt-1"
              value={current.application.stage}
              disabled={busy}
              onChange={(event) => void changeStage(event.target.value as ApplicationStage)}
            >
              {APPLICATION_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {APPLICATION_STAGE_LABELS[stage]}
                </option>
              ))}
            </Select>
          </div>
          <Button type="button" variant="secondary" size="sm" onClick={remove} disabled={busy}>
            Remove from tracker
          </Button>
        </div>
      ) : null}

      {message ? (
        <p role="status" className="mt-2 text-sm text-ink">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      ) : null}
    </section>
  );
}
