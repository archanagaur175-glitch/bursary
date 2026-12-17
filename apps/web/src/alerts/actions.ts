"use server";

/**
 * Delivers the signed-in applicant's due reminders on demand.
 *
 * The scheduled job lands with P4-T06; until then the tracker offers the same
 * path the job will run, scoped to one account. A server action is a public
 * endpoint, so the session is read here rather than trusted from the client.
 *
 * The message names the transport: with no Resend credentials a reminder is
 * processed through the console transport, and saying "sent" would claim an
 * email that never left the server.
 */
import { revalidatePath } from "next/cache";

import { getSession } from "../auth/session";
import { serverDatabase } from "../db/server";
import { ACTION_TOO_MANY, actionBudget } from "../http/limiters";
import { selectMailer } from "../mail/mailer";
import { siteUrl } from "../site";

import { deliverDueReminders } from "./reminders";

export type ReminderDeliveryResult =
  | { readonly ok: true; readonly message: string }
  | { readonly ok: false; readonly message: string };

const ENDED = "Your session has ended. Sign in again to send reminders.";
const FAILED =
  "We could not deliver reminders just now. They stay scheduled; try again in a moment.";
const NONE_DUE = "No reminders are due yet. A reminder fires at 09:00 UTC on the day you chose.";

function plural(count: number): string {
  return count === 1 ? "reminder" : "reminders";
}

export async function deliverRemindersAction(): Promise<ReminderDeliveryResult> {
  const session = await getSession();
  if (!session) return { ok: false, message: ENDED };
  const budget = await actionBudget(session.user.id);
  if (budget === "limited") return { ok: false, message: ACTION_TOO_MANY };
  if (budget === "unavailable") return { ok: false, message: FAILED };

  try {
    const mailer = selectMailer();
    const result = await deliverDueReminders(serverDatabase(), mailer, {
      userId: session.user.id,
      now: new Date(),
      origin: siteUrl(),
    });

    revalidatePath("/tracker");

    if (result.due === 0) return { ok: true, message: NONE_DUE };

    if (result.sent === 0) {
      return {
        ok: false,
        message: `Could not deliver ${result.failed} due ${plural(result.failed)}. They stay scheduled, so try again in a moment.`,
      };
    }

    const processed = mailer.kind === "console";
    const delivered = `${result.sent} ${plural(result.sent)}`;
    const left = `${result.failed} ${plural(result.failed)} could not be delivered and stay scheduled.`;

    if (processed) {
      const base = `Processed ${delivered}. No mail transport is configured, so the message${result.sent === 1 ? "" : "s"} went to the server log instead of an inbox.`;
      return { ok: true, message: result.failed > 0 ? `${base} ${left}` : base };
    }

    const base = `Sent ${delivered} to ${session.user.email}.`;
    return { ok: true, message: result.failed > 0 ? `${base} ${left}` : base };
  } catch (error) {
    // Name only: a driver or vendor message can carry configuration.
    console.error("reminder action failed:", error instanceof Error ? error.name : "unknown");
    return { ok: false, message: FAILED };
  }
}
