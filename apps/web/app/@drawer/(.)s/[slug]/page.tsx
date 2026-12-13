import { notFound } from "next/navigation";

import { loadDetailApplicationState, type ApplicationState } from "@/src/applications/state";
import { serverDatabase } from "@/src/db/server";
import { loadScholarshipDetail } from "@/src/scholarship/detail-query";
import { DrawerShell } from "@/src/scholarship/drawer-shell";
import { DetailUnavailable, ScholarshipDetail } from "@/src/scholarship/scholarship-detail";

interface InterceptedDetailProps {
  params: Promise<{ slug: string }>;
}

/**
 * `/s/[slug]` reached by a client-side navigation from the catalogue: the same
 * record loads into the drawer over the results, and closing it returns to the
 * filtered page. A direct visit renders `app/s/[slug]/page.tsx` instead.
 */
export default async function InterceptedScholarshipPage({ params }: InterceptedDetailProps) {
  const { slug } = await params;
  const today = new Date().toISOString().slice(0, 10);

  let detail: Awaited<ReturnType<typeof loadScholarshipDetail>>;
  try {
    detail = await loadScholarshipDetail(serverDatabase(), slug);
  } catch (error) {
    console.error("scholarship detail failed:", error instanceof Error ? error.name : "unknown");
    return (
      <DrawerShell>
        <DetailUnavailable />
      </DrawerShell>
    );
  }

  if (!detail) notFound();

  let application: ApplicationState;
  try {
    application = await loadDetailApplicationState(serverDatabase(), slug);
  } catch (error) {
    console.error("application state failed:", error instanceof Error ? error.name : "unknown");
    application = { status: "unavailable" };
  }

  return (
    <DrawerShell>
      <ScholarshipDetail detail={detail} today={today} application={application} />
    </DrawerShell>
  );
}
