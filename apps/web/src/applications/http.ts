/**
 * Shared response shapes for the applications API.
 *
 * A private list must not be cached by a shared proxy, and an error body carries
 * copy the interface can show — never a driver message, which can contain the
 * connection string. The API is the only write path; the detail control and any
 * future tracker screen call the same endpoints.
 */
import { NextResponse } from "next/server";

const NO_STORE = { "Cache-Control": "no-store" };

export function jsonOk(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: NO_STORE });
}

export const SIGNED_OUT = "Sign in to use the tracker.";
export const INVALID_BODY = "Some fields need fixing before saving.";
export const MISSING_APPLICATION = "No such application.";
export const UNAVAILABLE = "The tracker is unavailable just now.";
export const NO_DEADLINE =
  "This award states no deadline, so a reminder has nothing to count down to.";
export const REMINDER_PAST = "That reminder time has already passed. Choose a later lead time.";
