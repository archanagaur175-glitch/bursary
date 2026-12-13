"use client";

/**
 * The board's one client for the applications API.
 *
 * Every call returns either the parsed row or a message that is safe to show,
 * so a component never has to invent copy for a status code. A 401 is its own
 * message: the session ending mid-edit is not the same failure as a rejected
 * change, and the two need different next steps. Responses are re-parsed with
 * the shared contracts, so a shape the server does not really send is treated
 * as a failed write rather than adopted on trust.
 */
import {
  applicationNoteSchema,
  applicationSchema,
  applicationTaskSchema,
  reminderSchema,
  type Application,
  type ApplicationNote,
  type ApplicationStage,
  type ApplicationTask,
  type Reminder,
} from "@bursary/schema";

export type ApiResult<T> =
  { readonly ok: true; readonly data: T } | { readonly ok: false; readonly message: string };

const SESSION = "Your session has ended. Sign in again to use the tracker.";
const NETWORK = "We could not reach the tracker just now. Try again in a moment.";
const GENERIC = "The tracker could not complete that change.";

interface Parser<T> {
  safeParse(input: unknown): { readonly success: true; readonly data: T } | { success: false };
}

async function failureMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "error" in body) {
      const message = (body as { error: unknown }).error;
      if (typeof message === "string" && message.trim().length > 0) return message;
    }
  } catch {
    // A body that is not JSON tells us nothing; the generic line is honest.
  }
  return GENERIC;
}

async function call<T>(
  path: string,
  init: RequestInit,
  key: string,
  parse: Parser<T>,
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json" },
    });

    if (response.status === 401) return { ok: false, message: SESSION };
    if (!response.ok) return { ok: false, message: await failureMessage(response) };

    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null || !(key in body)) {
      return { ok: false, message: GENERIC };
    }

    const parsed = parse.safeParse((body as Record<string, unknown>)[key]);
    return parsed.success ? { ok: true, data: parsed.data } : { ok: false, message: GENERIC };
  } catch {
    return { ok: false, message: NETWORK };
  }
}

async function callVoid(path: string, init: RequestInit): Promise<ApiResult<null>> {
  try {
    const response = await fetch(path, init);
    if (response.status === 401) return { ok: false, message: SESSION };
    if (!response.ok) return { ok: false, message: await failureMessage(response) };
    return { ok: true, data: null };
  } catch {
    return { ok: false, message: NETWORK };
  }
}

const base = (applicationId: string) => `/api/applications/${applicationId}`;

export function moveStage(
  applicationId: string,
  stage: ApplicationStage,
): Promise<ApiResult<Application>> {
  return call(
    base(applicationId),
    { method: "PATCH", body: JSON.stringify({ stage }) },
    "application",
    applicationSchema,
  );
}

export function addTask(applicationId: string, label: string): Promise<ApiResult<ApplicationTask>> {
  return call(
    `${base(applicationId)}/tasks`,
    { method: "POST", body: JSON.stringify({ label }) },
    "task",
    applicationTaskSchema,
  );
}

export function setTaskDone(
  applicationId: string,
  taskId: string,
  done: boolean,
): Promise<ApiResult<ApplicationTask>> {
  return call(
    `${base(applicationId)}/tasks/${taskId}`,
    { method: "PATCH", body: JSON.stringify({ done }) },
    "task",
    applicationTaskSchema,
  );
}

export function removeTask(applicationId: string, taskId: string): Promise<ApiResult<null>> {
  return callVoid(`${base(applicationId)}/tasks/${taskId}`, { method: "DELETE" });
}

export function addNote(applicationId: string, body: string): Promise<ApiResult<ApplicationNote>> {
  return call(
    `${base(applicationId)}/notes`,
    { method: "POST", body: JSON.stringify({ body }) },
    "note",
    applicationNoteSchema,
  );
}

export function removeNote(applicationId: string, noteId: string): Promise<ApiResult<null>> {
  return callVoid(`${base(applicationId)}/notes/${noteId}`, { method: "DELETE" });
}

export function addReminder(
  applicationId: string,
  daysBefore: number,
): Promise<ApiResult<Reminder>> {
  return call(
    `${base(applicationId)}/reminders`,
    { method: "POST", body: JSON.stringify({ daysBefore }) },
    "reminder",
    reminderSchema,
  );
}

export function removeReminder(
  applicationId: string,
  reminderId: string,
): Promise<ApiResult<null>> {
  return callVoid(`${base(applicationId)}/reminders/${reminderId}`, { method: "DELETE" });
}
