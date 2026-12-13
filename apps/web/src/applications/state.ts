/**
 * The detail surface's tracker state, and the one loader both routes share.
 *
 * Four honest states: a visitor with no session is asked to sign in; a signed
 * user either has a row, does not, or the read failed. The last one is not
 * "not saved" — offering Save over an unknown state would claim the award was
 * not saved when it might be, so the control says the read failed instead.
 */
import type { Application } from "@bursary/schema";

import { getSession } from "../auth/session";
import type { ServerDatabase } from "../db/server";

import { loadApplicationFor } from "./query";

export type ApplicationState =
  | { readonly status: "signed-out" }
  | { readonly status: "unavailable" }
  | { readonly status: "none" }
  | { readonly status: "saved"; readonly application: Application };

/** `userId` is null when no session was found; the read itself may still fail. */
export async function loadApplicationState(
  db: ServerDatabase,
  userId: string | null,
  slug: string,
): Promise<ApplicationState> {
  if (!userId) return { status: "signed-out" };

  const application = await loadApplicationFor(db, userId, slug);
  return application ? { status: "saved", application } : { status: "none" };
}

/**
 * The state for one detail surface, session included. The caller turns a thrown
 * read into `unavailable`; this function only distinguishes "no session".
 */
export async function loadDetailApplicationState(
  db: ServerDatabase,
  slug: string,
): Promise<ApplicationState> {
  const session = await getSession();
  return loadApplicationState(db, session?.user.id ?? null, slug);
}
