import { NextResponse } from "next/server";

import { taskPatchSchema } from "@bursary/schema";

import { jsonError, jsonOk, MISSING_APPLICATION } from "@/src/applications/http";
import {
  authorisedApplication,
  childId,
  readBody,
  serverFailure,
} from "@/src/applications/tracker-http";
import { deleteTask, setTaskDone } from "@/src/applications/tracker-query";
import { serverDatabase } from "@/src/db/server";

export const dynamic = "force-dynamic";

interface TaskItemProps {
  params: Promise<{ id: string; taskId: string }>;
}

/** Ticks or unticks one owned checklist item. */
export async function PATCH(request: Request, { params }: TaskItemProps) {
  const { id, taskId } = await params;
  const auth = await authorisedApplication(request, id);
  if (!auth.ok) return auth.response;

  const item = childId(taskId);
  if (!item) return jsonError(MISSING_APPLICATION, 404);

  const body = await readBody(request, (input) => taskPatchSchema.safeParse(input));
  if (!body.ok) return body.response;

  try {
    const task = await setTaskDone(
      serverDatabase(),
      auth.userId,
      auth.applicationId,
      item,
      body.data.done,
    );
    if (!task) return jsonError(MISSING_APPLICATION, 404);
    return jsonOk({ task });
  } catch (error) {
    return serverFailure("task update failed", error);
  }
}

/** Removes one owned checklist item. */
export async function DELETE(request: Request, { params }: TaskItemProps) {
  const { id, taskId } = await params;
  const auth = await authorisedApplication(request, id);
  if (!auth.ok) return auth.response;

  const item = childId(taskId);
  if (!item) return jsonError(MISSING_APPLICATION, 404);

  try {
    const removed = await deleteTask(serverDatabase(), auth.userId, auth.applicationId, item);
    if (!removed) return jsonError(MISSING_APPLICATION, 404);
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverFailure("task remove failed", error);
  }
}
