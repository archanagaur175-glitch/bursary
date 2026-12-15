import { NextResponse } from "next/server";

import { jsonError, MISSING_APPLICATION } from "@/src/applications/http";
import { authorisedApplication, childId, serverFailure } from "@/src/applications/tracker-http";
import { deleteNote } from "@/src/applications/tracker-query";
import { serverDatabase } from "@/src/db/server";

export const dynamic = "force-dynamic";

interface NoteItemProps {
  params: Promise<{ id: string; noteId: string }>;
}

/** Removes one owned note. */
export async function DELETE(request: Request, { params }: NoteItemProps) {
  const { id, noteId } = await params;
  const auth = await authorisedApplication(request, id);
  if (!auth.ok) return auth.response;

  const item = childId(noteId);
  if (!item) return jsonError(MISSING_APPLICATION, 404);

  try {
    const removed = await deleteNote(serverDatabase(), auth.userId, auth.applicationId, item);
    if (!removed) return jsonError(MISSING_APPLICATION, 404);
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return serverFailure("note remove failed", error);
  }
}
