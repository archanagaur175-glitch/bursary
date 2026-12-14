import { reminderInputSchema } from "@bursary/schema";

import {
  jsonError,
  jsonOk,
  MISSING_APPLICATION,
  NO_DEADLINE,
  REMINDER_PAST,
} from "@/src/applications/http";
import { authorisedApplication, readBody, serverFailure } from "@/src/applications/tracker-http";
import { createReminder } from "@/src/applications/tracker-query";
import { serverDatabase } from "@/src/db/server";

export const dynamic = "force-dynamic";

interface ReminderRouteProps {
  params: Promise<{ id: string }>;
}

/**
 * Schedules one reminder from the saved deadline.
 *
 * The body names a lead time, not an instant: the stored time is derived once
 * from the snapshot, so a client cannot choose a time the interface never
 * offered, and a passed deadline is refused instead of silently moved.
 */
export async function POST(request: Request, { params }: ReminderRouteProps) {
  const { id } = await params;
  const auth = await authorisedApplication(request, id);
  if (!auth.ok) return auth.response;

  const body = await readBody(request, (input) => reminderInputSchema.safeParse(input));
  if (!body.ok) return body.response;

  try {
    const result = await createReminder(
      serverDatabase(),
      auth.userId,
      auth.applicationId,
      body.data,
    );
    if (!result) return jsonError(MISSING_APPLICATION, 404);
    if (!result.ok) {
      return jsonError(result.reason === "past" ? REMINDER_PAST : NO_DEADLINE, 400);
    }
    return jsonOk({ reminder: result.reminder }, result.created ? 201 : 200);
  } catch (error) {
    return serverFailure("reminder create failed", error);
  }
}
