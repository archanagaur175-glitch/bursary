import { NextResponse } from "next/server";

import { jsonError, MISSING_APPLICATION } from "@/src/applications/http";
import { authorisedApplication, childId, serverFailure } from "@/src/applications/tracker-http";
import { deleteReminder } from "@/src/applications/tracker-query";
import { serverDatabase } from "@/src/db/server";

export const dynamic = "force-dynamic";

interface ReminderItemProps {
  params: Promise<{ id: string; reminderId: string }>;
}

/** Cancels one owned reminder. */
export async function DELETE(request: Request, { params }: ReminderItemProps) {
  const { id, reminderId } = await params;
  const auth = await authorisedApplication(request, id);
  if (!auth.ok) return auth.response;

  const item = childId(reminderId);
  if (!item) return jsonError(MISSING_APPLICATION, 404);

  try {
    const removed = await deleteReminder(serverDatabase(), auth.userId, auth.applicationId, item);
    if (!removed) return jsonError(MISSING_APPLICATION, 404);
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverFailure("reminder remove failed", error);
  }
}
