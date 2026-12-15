import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";

import { serverDatabase } from "@/src/db/server";
import { siteUrl } from "@/src/site";
import { loadDetailApplicationState, type ApplicationState } from "@/src/applications/state";
import { loadScholarshipDetail } from "@/src/scholarship/detail-query";
import { scholarshipJsonLd, serializeJsonLd } from "@/src/scholarship/json-ld";
import { scholarshipMetadata } from "@/src/scholarship/metadata";
import { DetailUnavailable, ScholarshipDetail } from "@/src/scholarship/scholarship-detail";

interface ScholarshipPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * Metadata and the page both need the record. React's `cache` scopes the read
 * to one request, so the shared loader runs once instead of twice.
 */
const loadDetail = cache((slug: string) => loadScholarshipDetail(serverDatabase(), slug));

export async function generateMetadata({ params }: ScholarshipPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const detail = await loadDetail(slug);
    return detail ? scholarshipMetadata(detail) : { title: "Scholarship details" };
  } catch (error) {
    console.error("scholarship metadata failed:", error instanceof Error ? error.name : "unknown");
    return { title: "Scholarship details" };
  }
}

/**
 * The full page for a direct visit or a refresh. The intercepted drawer shows
 * the same `ScholarshipDetail` component; only this page carries the document
 * metadata and the JSON-LD record, so the drawer never duplicates them.
 */
export default async function ScholarshipPage({ params }: ScholarshipPageProps) {
  const { slug } = await params;
  const today = new Date().toISOString().slice(0, 10);
  const db = serverDatabase();

  // The detail and the viewer's tracker state are independent reads; start
  // both before awaiting either so the page waits for one, not two.
  const applicationPromise: Promise<ApplicationState> = loadDetailApplicationState(db, slug).catch(
    (error) => {
      console.error("application state failed:", error instanceof Error ? error.name : "unknown");
      return { status: "unavailable" } as const;
    },
  );

  let detail: Awaited<ReturnType<typeof loadDetail>>;
  try {
    detail = await loadDetail(slug);
  } catch (error) {
    console.error("scholarship detail failed:", error instanceof Error ? error.name : "unknown");
    await applicationPromise;
    return (
      <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link href="/" className="text-sm text-accent">
          ← Back to scholarships
        </Link>
        <div className="mt-6">
          <DetailUnavailable headingLevel="page" />
        </div>
      </main>
    );
  }

  if (!detail) {
    await applicationPromise;
    notFound();
  }

  const application = await applicationPromise;

  const jsonLd = serializeJsonLd(scholarshipJsonLd(detail, `${siteUrl()}/s/${detail.slug}`));

  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <Link href="/" className="text-sm text-accent">
        ← Back to scholarships
      </Link>
      <div className="mt-6">
        <ScholarshipDetail
          detail={detail}
          today={today}
          application={application}
          headingLevel="page"
        />
      </div>
    </main>
  );
}
