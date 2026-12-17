"use server";

/**
 * The one write path for saved filters and their digests.
 *
 * A server action is a public endpoint, so each action re-reads the session and
 * re-parses its payload with the shared contract. Ownership is enforced in the
 * query layer (every statement filters `user_id`), so a foreign id behaves like
 * a missing one and the caller learns nothing from the answer.
 *
 * "Send now" is honest about the transport: with no Resend credentials the
 * digest is recorded and written to the server log, and the message says that
 * rather than claiming an email left the building.
 */
import { revalidatePath } from "next/cache";

import { savedFilterAlertsPatchSchema, savedFilterIdSchema } from "@bursary/schema";

import { nextDigestPeriod } from "../alerts/digest";
import { sendDigest } from "../alerts/send";
import { getSession } from "../auth/session";
import { serverDatabase } from "../db/server";
import { ACTION_TOO_MANY, actionBudget } from "../http/limiters";
import { selectMailer } from "../mail/mailer";
import { siteUrl } from "../site";

import { toSavedFilterInput } from "./form";
import { latestDigests, loadSavedFilter, removeFilter, saveFilter, setFilterAlerts } from "./query";

export type SavedFilterResult =
  | { readonly ok: true; readonly message: string }
  | { readonly ok: false; readonly message: string };

const ENDED = "Your session has ended. Sign in again to change your filters.";
const SAVE_FAILED = "We could not save that filter just now. Try again in a moment.";
const UPDATE_FAILED = "We could not update that filter just now. Try again in a moment.";
const MISSING = "That saved filter no longer exists.";
const NOTHING_TO_SEND =
  "There is no new period to send yet. A later digest will cover newer awards.";
const SEND_FAILED = "We could not send that digest just now. Try again in a moment.";

/** Narrows `{ id }` without adding a schema package to the app. */
function readId(input: unknown): string | null {
  if (typeof input !== "object" || input === null || !("id" in input)) return null;
  const parsed = savedFilterIdSchema.safeParse((input as Record<string, unknown>).id);
  return parsed.success ? parsed.data : null;
}

function failure(error: unknown, message: string): SavedFilterResult {
  // Name only: a driver or vendor message can carry configuration.
  console.error("saved filter action failed:", error instanceof Error ? error.name : "unknown");
  return { ok: false, message };
}

async function deniedByBudget(
  userId: string,
  unavailable: string,
): Promise<SavedFilterResult | null> {
  const budget = await actionBudget(userId);
  if (budget === "ok") return null;
  return {
    ok: false,
    message: budget === "limited" ? ACTION_TOO_MANY : unavailable,
  };
}

export async function saveFilterAction(input: unknown): Promise<SavedFilterResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: ENDED };
  const denied = await deniedByBudget(session.user.id, SAVE_FAILED);
  if (denied) return denied;

  const parsed = toSavedFilterInput(input);
  if (!parsed.ok) return parsed;

  try {
    await saveFilter(serverDatabase(), session.user.id, parsed.input);
    revalidatePath("/filters");
    return { ok: true, message: "Saved to your filters." };
  } catch (error) {
    return failure(error, SAVE_FAILED);
  }
}

export async function setFilterAlertsAction(input: unknown): Promise<SavedFilterResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: ENDED };
  const denied = await deniedByBudget(session.user.id, UPDATE_FAILED);
  if (denied) return denied;

  const parsed = savedFilterAlertsPatchSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: MISSING };

  try {
    const row = await setFilterAlerts(
      serverDatabase(),
      session.user.id,
      parsed.data.id,
      parsed.data.alertsEnabled,
    );
    if (!row) return { ok: false, message: MISSING };
    revalidatePath("/filters");
    return {
      ok: true,
      message: parsed.data.alertsEnabled ? "Alerts turned on." : "Alerts turned off.",
    };
  } catch (error) {
    return failure(error, UPDATE_FAILED);
  }
}

export async function removeFilterAction(input: unknown): Promise<SavedFilterResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: ENDED };
  const denied = await deniedByBudget(session.user.id, UPDATE_FAILED);
  if (denied) return denied;

  const id = readId(input);
  if (!id) return { ok: false, message: MISSING };

  try {
    const removed = await removeFilter(serverDatabase(), session.user.id, id);
    if (!removed) return { ok: false, message: MISSING };
    revalidatePath("/filters");
    return { ok: true, message: "Filter deleted." };
  } catch (error) {
    return failure(error, UPDATE_FAILED);
  }
}

export async function sendDigestAction(input: unknown): Promise<SavedFilterResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: ENDED };
  const denied = await deniedByBudget(session.user.id, SEND_FAILED);
  if (denied) return denied;

  const id = readId(input);
  if (!id) return { ok: false, message: MISSING };

  const db = serverDatabase();

  try {
    const filter = await loadSavedFilter(db, session.user.id, id);
    if (!filter) return { ok: false, message: MISSING };

    const digests = await latestDigests(db, session.user.id, [filter.id]);
    const lastEnd = digests.get(filter.id)?.periodEnd ?? null;
    const today = new Date().toISOString().slice(0, 10);
    const period = nextDigestPeriod(lastEnd, today);
    if (!period) return { ok: false, message: NOTHING_TO_SEND };

    const mailer = selectMailer();
    const result = await sendDigest({
      db,
      userId: session.user.id,
      recipient: session.user.email,
      filter,
      period,
      mailer,
      origin: siteUrl(),
    });

    revalidatePath("/filters");

    if (result.status === "already") {
      return { ok: false, message: "A digest for this period was already sent." };
    }

    const count = result.total;
    if (mailer.kind === "console") {
      return {
        ok: true,
        message:
          count === 0
            ? "Recorded a digest with no new matches. No mail transport is configured, so the message went to the server log."
            : `Recorded a digest with ${count} ${count === 1 ? "match" : "matches"}. No mail transport is configured, so the message went to the server log.`,
      };
    }

    return {
      ok: true,
      message:
        count === 0
          ? `Sent a digest with no new matches to ${session.user.email}.`
          : `Sent a digest with ${count} ${count === 1 ? "match" : "matches"} to ${session.user.email}.`,
    };
  } catch (error) {
    return failure(error, SEND_FAILED);
  }
}
