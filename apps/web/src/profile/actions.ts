"use server";

/**
 * The one write path for the onboarding form.
 *
 * A server action is a public endpoint, so it repeats every check the form did:
 * the session must exist, and the payload is re-parsed with the shared contract
 * before it reaches the database. The client is never trusted to have validated
 * anything, and the user only sees a message that is true.
 */
import { profileInputSchema } from "@bursary/schema";

import { getSession } from "../auth/session";
import { serverDatabase } from "../db/server";
import { ACTION_TOO_MANY, actionBudget } from "../http/limiters";

import { saveProfile } from "./query";

export type SaveProfileResult =
  { readonly ok: true } | { readonly ok: false; readonly message: string };

const UNCHANGED = "We could not save your answers just now. Try again in a moment.";
const ENDED = "Your session has ended. Sign in again to save this.";

export async function saveProfileAction(input: unknown): Promise<SaveProfileResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: ENDED };
  const budget = await actionBudget(session.user.id);
  if (budget === "limited") return { ok: false, message: ACTION_TOO_MANY };
  if (budget === "unavailable") return { ok: false, message: UNCHANGED };

  const parsed = profileInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Some answers need fixing before saving." };
  }

  try {
    await saveProfile(serverDatabase(), session.user.id, parsed.data);
    return { ok: true };
  } catch (error) {
    // Name only: a driver message can carry the connection string.
    console.error("profile save failed:", error instanceof Error ? error.name : "unknown");
    return { ok: false, message: UNCHANGED };
  }
}
