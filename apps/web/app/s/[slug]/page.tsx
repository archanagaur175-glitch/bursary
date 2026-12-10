import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { searchDatabase } from "@/src/search/server";
import { loadScholarshipDetail } from "@/src/scholarship/detail-query";
import { DetailUnavailable, ScholarshipDetail } from "@/src/scholarship/scholarship-detail";

export const metadata: Metadata = {
  title: "Scholarship details",
  description: "The verified facts, eligibility and source behind one scholarship.",
};

interface ScholarshipPageProps {
  params: Promise<{ slug: string }>;
}

/**
 * The full page for a direct visit or a refresh. The intercepted drawer shows
 * this same component; per-scholarship metadata and JSON-LD arrive with
 * P2-T13.
 */
export default async function ScholarshipPage({ params }: ScholarshipPageProps) {
  const { slug } = await params;
  const today = new Date().toISOString().slice(0, 10);

  let detail: Awaited<ReturnType<typeof loadScholarshipDetail>>;
  try {
    detail = await loadScholarshipDetail(searchDatabase(), slug);
  } catch (error) {
    console.error("scholarship detail failed:", error instanceof Error ? error.name : "unknown");
    return (
      <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link href="/" className="text-sm text-accent">
          ← Back to scholarships
        </Link>
        <div className="mt-6">
          <DetailUnavailable />
        </div>
      </main>
    );
  }

  if (!detail) notFound();

  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/" className="text-sm text-accent">
        ← Back to scholarships
      </Link>
      <div className="mt-6">
        <ScholarshipDetail detail={detail} today={today} />
      </div>
    </main>
  );
}
