/**
 * The common gate for a mutating JSON endpoint: session, origin and budget.
 *
 * Order matters: an anonymous caller always learns only that they are signed
 * out, a signed-in caller from another origin learns nothing about the body,
 * and a caller over budget is stopped before the database is touched.
 */
import type { NextResponse } from "next/server";

import { getSession } from "../auth/session";

import { CROSS_ORIGIN, jsonError, jsonRateLimited } from "./json";
import { API_LIMIT } from "./limiters";
import { isSameOrigin } from "./origin";

export type Guard =
  | { readonly ok: true; readonly userId: string }
  | { readonly ok: false; readonly response: NextResponse };

export async function authoriseMutation(request: Request, signedOut: string): Promise<Guard> {
  const session = await getSession();
  if (!session) return { ok: false, response: jsonError(signedOut, 401) };

  if (!isSameOrigin(request)) return { ok: false, response: jsonError(CROSS_ORIGIN, 403) };

  const limit = API_LIMIT.check(session.user.id);
  if (!limit.allowed) {
    return { ok: false, response: jsonRateLimited(limit.retryAfterSeconds) };
  }

  return { ok: true, userId: session.user.id };
}
