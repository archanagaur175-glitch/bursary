import { noteInputSchema } from "@bursary/schema";

import { jsonError, jsonOk, MISSING_APPLICATION } from "@/src/applications/http";
import { authorisedApplication, readBody, serverFailure } from "@/src/applications/tracker-http";
import { createNote } from "@/src/applications/tracker-query";
import { serverDatabase } from "@/src/db/server";

export const dynamic = "force-dynamic";

interface NoteRouteProps {
  params: Promise<{ id: string }>;
}

/** Adds one note to an owned application. */
export async function POST(request: Request, { params }: NoteRouteProps) {
  const { id } = await params;
  const auth = await authorisedApplication(request, id);
  if (!auth.ok) return auth.response;

  const body = await readBody(request, (input) => noteInputSchema.safeParse(input));
  if (!body.ok) return body.response;

  try {
    const note = await createNote(serverDatabase(), auth.userId, auth.applicationId, body.data);
    if (!note) return jsonError(MISSING_APPLICATION, 404);
    return jsonOk({ note }, 201);
  } catch (error) {
    return serverFailure("note create failed", error);
  }
}
