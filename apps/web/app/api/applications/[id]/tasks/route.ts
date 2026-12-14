import { taskInputSchema } from "@bursary/schema";

import { jsonError, jsonOk, MISSING_APPLICATION } from "@/src/applications/http";
import { authorisedApplication, readBody, serverFailure } from "@/src/applications/tracker-http";
import { createTask } from "@/src/applications/tracker-query";
import { serverDatabase } from "@/src/db/server";

export const dynamic = "force-dynamic";

interface TaskRouteProps {
  params: Promise<{ id: string }>;
}

/** Adds one checklist item to an owned application. */
export async function POST(request: Request, { params }: TaskRouteProps) {
  const { id } = await params;
  const auth = await authorisedApplication(request, id);
  if (!auth.ok) return auth.response;

  const body = await readBody(request, (input) => taskInputSchema.safeParse(input));
  if (!body.ok) return body.response;

  try {
    const task = await createTask(serverDatabase(), auth.userId, auth.applicationId, body.data);
    if (!task) return jsonError(MISSING_APPLICATION, 404);
    return jsonOk({ task }, 201);
  } catch (error) {
    return serverFailure("task create failed", error);
  }
}
