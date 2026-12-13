/**
 * Shared plumbing for the tracker's child routes.
 *
 * A task, note or reminder lives under one application, so every verb starts
 * the same way: a session, a well-formed application id and, inside the query,
 * an ownership check. A malformed or foreign id answers 404, never 400, so a
 * caller cannot tell a missing row from someone else's.
 */
import type { NextResponse } from "next/server";

import { applicationIdSchema } from "@bursary/schema";

import { getSession } from "../auth/session";

import { INVALID_BODY, jsonError, MISSING_APPLICATION, SIGNED_OUT, UNAVAILABLE } from "./http";

export type Authorised =
  | { readonly ok: true; readonly userId: string; readonly applicationId: string }
  | { readonly ok: false; readonly response: NextResponse };

export async function authorisedApplication(id: string): Promise<Authorised> {
  const session = await getSession();
  if (!session) return { ok: false, response: jsonError(SIGNED_OUT, 401) };

  const parsed = applicationIdSchema.safeParse(id);
  if (!parsed.success) return { ok: false, response: jsonError(MISSING_APPLICATION, 404) };

  return { ok: true, userId: session.user.id, applicationId: parsed.data };
}

export type Body<T> =
  { readonly ok: true; readonly data: T } | { readonly ok: false; readonly response: NextResponse };

/**
 * Re-parses a JSON body with a shared contract; a route handler is a public
 * endpoint, so the browser is never trusted to have validated anything.
 */
export async function readBody<T>(
  request: Request,
  parse: (input: unknown) => { readonly success: true; readonly data: T } | { success: false },
): Promise<Body<T>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, response: jsonError(INVALID_BODY, 400) };
  }

  const parsed = parse(body);
  if (!parsed.success) return { ok: false, response: jsonError(INVALID_BODY, 400) };
  return { ok: true, data: parsed.data };
}

/** A child id is a uuid; anything else can only be missing. */
export function childId(id: string): string | null {
  return applicationIdSchema.safeParse(id).success ? id : null;
}

/** Logs the error name only — a driver message can carry the connection string. */
export function serverFailure(label: string, error: unknown): NextResponse {
  console.error(label, error instanceof Error ? error.name : "unknown");
  return jsonError(UNAVAILABLE, 500);
}
