/**
 * Shared response shapes for every private API route.
 *
 * A private response must not be cached by a shared proxy, and an error body
 * carries copy the interface can show — never a driver message, which can
 * contain the connection string.
 */
import { NextResponse } from "next/server";

const NO_STORE: Record<string, string> = { "Cache-Control": "no-store" };

export function jsonOk(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: NO_STORE });
}

export function jsonRateLimited(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: RATE_LIMITED },
    {
      status: 429,
      headers: { ...NO_STORE, "Retry-After": String(Math.max(1, retryAfterSeconds)) },
    },
  );
}

export const INVALID_BODY = "Some fields need fixing before saving.";
export const TOO_LARGE = "That request is too large.";
export const RATE_LIMITED = "Too many requests. Wait a moment and try again.";
export const LIMIT_UNAVAILABLE = "We could not check that request just now. Try again in a moment.";
export const CROSS_ORIGIN = "That request did not come from this site.";
