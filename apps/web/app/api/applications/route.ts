import { saveApplicationInputSchema } from "@bursary/schema";

import { INVALID_BODY, jsonError, jsonOk, SIGNED_OUT, UNAVAILABLE } from "@/src/applications/http";
import { loadApplications, saveApplication } from "@/src/applications/query";
import { getSession } from "@/src/auth/session";
import { serverDatabase } from "@/src/db/server";
import { readJson } from "@/src/http/body";
import { authoriseMutation } from "@/src/http/guard";

/** Both verbs read the session and the database, so nothing may be cached. */
export const dynamic = "force-dynamic";

/** The signed-in applicant's tracker, newest change first. */
export async function GET() {
  const session = await getSession();
  if (!session) return jsonError(SIGNED_OUT, 401);

  try {
    const applications = await loadApplications(serverDatabase(), session.user.id);
    return jsonOk({ applications });
  } catch (error) {
    // Name only: a driver message can carry the connection string.
    console.error("applications list failed:", error instanceof Error ? error.name : "unknown");
    return jsonError(UNAVAILABLE, 500);
  }
}

/**
 * Saves an award, or returns the row that already exists.
 *
 * The body is re-parsed with the shared contract because a route handler is a
 * public endpoint; the browser is never trusted to have validated anything.
 */
export async function POST(request: Request) {
  const auth = await authoriseMutation(request, SIGNED_OUT);
  if (!auth.ok) return auth.response;

  const body = await readJson(request);
  if (!body.ok) return body.response;

  const parsed = saveApplicationInputSchema.safeParse(body.data);
  if (!parsed.success) return jsonError(INVALID_BODY, 400);

  try {
    const result = await saveApplication(serverDatabase(), auth.userId, parsed.data);
    if (!result) return jsonError("No such scholarship.", 404);
    return jsonOk({ application: result.application }, result.created ? 201 : 200);
  } catch (error) {
    console.error("application save failed:", error instanceof Error ? error.name : "unknown");
    return jsonError(UNAVAILABLE, 500);
  }
}
