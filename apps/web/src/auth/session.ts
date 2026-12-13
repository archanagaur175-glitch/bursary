/**
 * Server-side session helpers.
 *
 * Neither function renders anything, so the reader stays usable from server
 * components, server actions and route handlers. `getSession` forwards the
 * incoming headers, which is how Better Auth finds its signed cookie.
 */
import { headers } from "next/headers";

import { getAuth, type Auth } from "./server";

export type Session = NonNullable<Awaited<ReturnType<Auth["api"]["getSession"]>>>;

export async function getSession(): Promise<Session | null> {
  return getAuth().api.getSession({ headers: await headers() });
}

/** A 401 the caller can map to a response, rather than a redirect invented here. */
export class UnauthenticatedError extends Error {
  readonly statusCode = 401;

  constructor() {
    super("A signed-in user is required");
    this.name = "UnauthenticatedError";
  }
}

export async function requireUser(): Promise<Session["user"]> {
  const session = await getSession();
  if (!session) throw new UnauthenticatedError();
  return session.user;
}
