import { NextResponse } from "next/server";

import { applicationIdSchema, applicationStagePatchSchema } from "@bursary/schema";

import {
  INVALID_BODY,
  jsonError,
  jsonOk,
  MISSING_APPLICATION,
  SIGNED_OUT,
  UNAVAILABLE,
} from "@/src/applications/http";
import { removeApplication, updateApplicationStage } from "@/src/applications/query";
import { serverDatabase } from "@/src/db/server";
import { readJson } from "@/src/http/body";
import { authoriseMutation } from "@/src/http/guard";

export const dynamic = "force-dynamic";

interface ApplicationRouteProps {
  params: Promise<{ id: string }>;
}

/**
 * A row that is absent and a row owned by someone else answer the same 404:
 * a different status would tell a caller that an id exists.
 */
function validId(id: string): string | null {
  return applicationIdSchema.safeParse(id).success ? id : null;
}

/** Moves one owned application to a different stage. */
export async function PATCH(request: Request, { params }: ApplicationRouteProps) {
  const auth = await authoriseMutation(request, SIGNED_OUT);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const applicationId = validId(id);
  if (!applicationId) return jsonError(MISSING_APPLICATION, 404);

  const body = await readJson(request);
  if (!body.ok) return body.response;

  const parsed = applicationStagePatchSchema.safeParse(body.data);
  if (!parsed.success) return jsonError(INVALID_BODY, 400);

  try {
    const application = await updateApplicationStage(
      serverDatabase(),
      auth.userId,
      applicationId,
      parsed.data.stage,
    );
    if (!application) return jsonError(MISSING_APPLICATION, 404);
    return jsonOk({ application });
  } catch (error) {
    console.error("application update failed:", error instanceof Error ? error.name : "unknown");
    return jsonError(UNAVAILABLE, 500);
  }
}

/** Removes one owned application from the tracker. */
export async function DELETE(request: Request, { params }: ApplicationRouteProps) {
  const auth = await authoriseMutation(request, SIGNED_OUT);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const applicationId = validId(id);
  if (!applicationId) return jsonError(MISSING_APPLICATION, 404);

  try {
    const removed = await removeApplication(serverDatabase(), auth.userId, applicationId);
    if (!removed) return jsonError(MISSING_APPLICATION, 404);
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("application remove failed:", error instanceof Error ? error.name : "unknown");
    return jsonError(UNAVAILABLE, 500);
  }
}
