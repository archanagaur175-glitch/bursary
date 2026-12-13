import { APPLICATION_STAGE_LABELS } from "@/src/applications/stages";
import { loadTracker } from "@/src/applications/tracker-query";
import { getSession } from "@/src/auth/session";
import { serverDatabase } from "@/src/db/server";
import { siteUrl } from "@/src/site";
import { buildCalendar, type CalendarEntry } from "@/src/tracker/ics";

/** The session and the rows are per request, so the file is never cached. */
export const dynamic = "force-dynamic";

function plain(body: string, status: number): Response {
  return new Response(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/**
 * The signed-in applicant's stated deadlines as an iCalendar file.
 *
 * Only the rows they own reach the file, and only a stated deadline becomes an
 * event; a silent deadline is skipped rather than filled in. A scheduled
 * reminder travels with its event as an alarm, so the downloaded calendar and
 * the tracker agree about when the applicant asked to be warned.
 */
export async function GET() {
  const session = await getSession();
  if (!session) return plain("Sign in to download your deadlines.", 401);

  try {
    const entries = await loadTracker(serverDatabase(), session.user.id);
    const events: CalendarEntry[] = [];

    for (const entry of entries) {
      if (entry.deadline === null) continue;
      events.push({
        id: entry.id,
        title: entry.scholarshipTitle,
        deadline: entry.deadline,
        stageLabel: APPLICATION_STAGE_LABELS[entry.stage],
        slug: entry.scholarshipSlug,
        reminders: entry.reminders
          .filter((reminder) => reminder.status === "scheduled")
          .map((reminder) => ({ id: reminder.id, sendAt: reminder.sendAt })),
      });
    }

    const body = buildCalendar({ entries: events, now: new Date(), origin: siteUrl() });

    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'attachment; filename="bursary-deadlines.ics"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    // Name only: a driver message can carry the connection string.
    console.error("calendar export failed:", error instanceof Error ? error.name : "unknown");
    return plain("Your calendar could not be built just now. Try again in a moment.", 503);
  }
}
